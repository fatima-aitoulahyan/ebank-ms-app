# E-Bank – Gestion des demandes de crédit

Projet de synthèse **Systèmes Distribués & Agentic AI** – ENSET Mohammedia, GLSID (encadrant : M. Mohamed Youssfi).

Ce dépôt (branche `feature/credit-management`) ajoute à l'application bancaire E-Bank un parcours de **demande de crédit** :
dépôt par le client depuis **Angular** ou **Telegram**, traitement par le **conseiller**, événements **Apache Kafka**,
sécurité **Keycloak / OAuth 2.0**, et assistant IA relié aux microservices par **MCP**.

> **Équipe** : Fatima Aitoulahyan, `<membre 2>`, `<membre 3>`

## Sommaire

1. [Architecture](#1-architecture)
2. [Microservices et ports](#2-microservices-et-ports)
3. [Prérequis](#3-prérequis)
4. [Lancement pas à pas](#4-lancement-pas-à-pas)
5. [Configuration de Kafka](#5-configuration-de-kafka)
6. [Sécurité Keycloak](#6-sécurité-keycloak)
7. [Comptes de démonstration](#7-comptes-de-démonstration)
8. [API du service de crédit](#8-api-du-service-de-crédit)
9. [Scénarios de démonstration](#9-scénarios-de-démonstration)
10. [Extension choisie](#10-extension-choisie)
11. [Problèmes connus](#11-problèmes-connus)
12. [Index des captures](#12-index-des-captures)

---

## 1. Architecture

![Architecture E-Bank](captures/20.png)

Le schéma montre les deux parcours de dépôt, le rôle de Keycloak, l'appel des outils via MCP et les échanges Kafka.

**Parcours Angular.** Le client ou le conseiller se connecte à l'application Angular (port 4200). Keycloak authentifie
l'utilisateur par OpenID Connect et délivre un JWT. Angular appelle l'API Gateway (9999) avec ce jeton, et la gateway
route vers le `credit-service` (8084), qui valide le JWT et applique les droits.

**Parcours Telegram.** Le message arrive au `ebank-bot` (8059). Le bot envoie la demande au modèle Ollama
(`qwen2.5:3b`), qui appelle les outils exposés par les serveurs **MCP** (Customer, Account, Credit). Le `credit-service`
enregistre la demande avec le canal `TELEGRAM`.

**Keycloak** (port 8180, realm `ebank`) authentifie les utilisateurs d'Angular et fournit les rôles `CLIENT`,
`ADVISOR` et `BOT`. Chaque microservice est un *resource server* qui valide le JWT et contrôle les rôles côté serveur.

**Kafka** (port 9092) : le `credit-service` publie un événement après l'enregistrement en base, à la création d'une
demande puis après la décision du conseiller. La clé du message est la **référence** de la demande. Voir
[section 5](#5-configuration-de-kafka).

**Eureka** (8761) assure la découverte des services.

## 2. Microservices et ports

| Composant | Port | Rôle |
|---|---|---|
| `angular-front` | 4200 | Interface client et espace conseiller |
| `gateway-service` | 9999 | Point d'entrée, routage |
| `discovery-service` (Eureka) | 8761 | Annuaire des services |
| `customer-service` | 8058 | Gestion des clients (+ serveur MCP) |
| `ebank-service` (comptes) | 8057 | Comptes bancaires (+ serveur MCP) |
| `credit-service` | 8084 | Demandes de crédit, décisions, tableau de bord (+ serveur MCP) |
| `ebank-bot` | 8059 | Bot Telegram + ChatClient Spring AI |
| Keycloak | 8180 | Authentification, realm `ebank` |
| Apache Kafka | 9092 | Bus d'événements |
| Ollama | 11434 | Modèle de langage local |

Swagger du service de comptes (`http://localhost:8057/swagger-ui/index.html`) :

![Swagger du service de comptes](captures/accounts-swagger.jpg)

## 3. Prérequis

- Java 21, Maven
- Node.js et Angular CLI
- Docker (Kafka, Keycloak, MySQL)
- Ollama avec un modèle compatible *tool calling* : `ollama pull qwen2.5:3b` (un modèle plus gros comme
  `qwen2.5:7b` donne de meilleurs résultats)
- Un bot Telegram créé avec @BotFather (jeton à fournir via la propriété `telegram-tocken`)

## 4. Lancement pas à pas

Ordre recommandé :

```bash
# 1. Infrastructure (adapter à votre docker-compose)
docker compose up -d            # Kafka, Keycloak, MySQL

# 2. Découverte puis gateway
cd discovery-service && ./mvnw spring-boot:run
cd gateway-service   && ./mvnw spring-boot:run

# 3. Microservices métier
cd customer-service  && ./mvnw spring-boot:run   # 8058
cd ebank-service     && ./mvnw spring-boot:run   # 8057
cd credit-service    && ./mvnw spring-boot:run   # 8084

# 4. Bot Telegram (après les serveurs MCP)
cd ebank-bot         && ./mvnw spring-boot:run   # 8059

# 5. Frontend
cd angular-front && npm install && ng serve      # http://localhost:4200
```

Configuration à renseigner dans `ebank-bot/src/main/resources/application.properties` :

```properties
spring.ai.ollama.base-url=http://localhost:11434
spring.ai.ollama.chat.options.model=qwen2.5:3b

spring.ai.mcp.client.streamable-http.connections.customer.url=http://localhost:8058/mcp
spring.ai.mcp.client.streamable-http.connections.account.url=http://localhost:8057/mcp
spring.ai.mcp.client.streamable-http.connections.credit.url=http://localhost:8084/mcp

telegram.tocken=${telegram-tocken}
# Client de démonstration pour le chatbot (sub Keycloak de client1)
ebank.demo-owner-sub=7789e986-c302-47d0-ae4d-4541c73b3aca
```

Les bases de données sont créées automatiquement (`createDatabaseIfNotExist=true`, `ddl-auto=update`).

## 5. Configuration de Kafka

Création des topics (noms à adapter à ceux du code) :

```bash
docker exec -it kafka kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic credit.requested --partitions 1 --replication-factor 1
docker exec -it kafka kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic credit.decided   --partitions 1 --replication-factor 1
```

| Élément | Valeur |
|---|---|
| Producteur | `credit-service`, après l'enregistrement en base |
| Clé du message | référence de la demande (par exemple `CR-28558554`) |
| Événements | `CreditRequested` (dépôt) et `CreditDecided` (décision du conseiller) |
| Identifiant | chaque événement porte un `eventId` unique (UUID) |
| Consommateur | `notification-service`, groupe `notification-service` |
| Idempotence | contrainte d'unicité sur `eventId` : un événement rejoué ne crée qu'une notification |

Configuration du producteur (`credit-service`) :

```properties
spring.kafka.bootstrap-servers=localhost:9092
spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer
spring.kafka.producer.value-serializer=org.springframework.kafka.support.serializer.JsonSerializer
```

Configuration du consommateur (`notification-service`) :

```properties
spring.kafka.consumer.group-id=notification-service
spring.kafka.consumer.auto-offset-reset=earliest
spring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.JsonDeserializer
spring.kafka.consumer.properties.spring.json.use.type.headers=false
spring.kafka.consumer.properties.spring.json.trusted.packages=*
```

Observer les messages en direct :

```bash
docker exec -it kafka kafka-console-consumer.sh --bootstrap-server localhost:9092 \
  --topic credit.decided --from-beginning \
  --property print.key=true
```

Rejouer les événements (arrêter d'abord le consommateur) :

```bash
docker exec -it kafka kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group notification-service --topic credit.decided \
  --reset-offsets --to-earliest --execute
```

## 6. Sécurité Keycloak

Realm **`ebank`**, trois rôles de realm : `CLIENT`, `ADVISOR`, `BOT`.

![Utilisateurs Keycloak](captures/17.png)

![Rôles du realm ebank](captures/18.png)

Règles appliquées **côté serveur** (Spring Security, `@PreAuthorize` / `hasRole`) :

| Rôle | Droits |
|---|---|
| `CLIENT` | Déposer une demande, consulter **uniquement ses propres** demandes (`/api/credits/mine`) |
| `ADVISOR` | Consulter toutes les demandes, décider, accéder au tableau de bord |
| `BOT` | Appels du chatbot (`/api/credits/bot/...`) |

Le propriétaire d'une demande est identifié par le claim `sub` du JWT (champ `ownerSub`).

## 7. Comptes de démonstration

Données fictives uniquement.

| Utilisateur | Rôle | Mot de passe |
|---|---|---|
| `client1` | `CLIENT` | `<à renseigner>` |
| `client2` | `CLIENT` | `<à renseigner>` |
| `advisor1` | `ADVISOR` | `<à renseigner>` |
| `botuser` | `BOT` | `<à renseigner>` |

## 8. API du service de crédit

Swagger : `http://localhost:8084/swagger-ui/index.html`

![Endpoints du credit-service](captures/8.png)

| Méthode | Chemin | Rôle requis | Description |
|---|---|---|---|
| `POST` | `/api/credits` | CLIENT | Dépôt d'une demande (canal `ANGULAR`) |
| `POST` | `/api/credits/bot` | BOT | Dépôt depuis Telegram (canal `TELEGRAM`) |
| `GET` | `/api/credits/mine` | CLIENT | Mes demandes |
| `GET` | `/api/credits/{reference}` | CLIENT (propriétaire) ou ADVISOR | Détail d'une demande |
| `GET` | `/api/credits` | ADVISOR | Toutes les demandes |
| `PUT` | `/api/credits/{reference}/decision` | ADVISOR | Accepter ou refuser, avec un motif |
| `GET` | `/api/credits/dashboard?from=&to=` | ADVISOR | Compteurs et délai moyen de décision |
| `GET` | `/api/credits/bot/mine/{ownerSub}` | BOT | Demandes d'un client, pour le chatbot |

## 9. Scénarios de démonstration

### Scénario 1 – Dépôt depuis Angular (client1)

Le client saisit le montant et la durée, vérifie le récapitulatif, puis confirme le dépôt.

![Formulaire de demande](captures/9.png)

![Étape de confirmation](captures/10.png)

![Demande enregistrée avec sa référence](captures/11.png)

Le même dépôt côté API (Swagger), avec le canal `ANGULAR` et le statut `PENDING` :

![POST /api/credits](captures/1.png)

![GET /api/credits/{reference}](captures/2.png)

### Scénario 2 – Dépôt depuis Telegram (même compte client)

Le client demande un crédit au bot ; le bot récapitule la demande et attend une **confirmation** avant d'appeler
`POST /api/credits/bot`.

> 📸 *Capture à ajouter : conversation Telegram de dépôt + confirmation, puis demande avec le canal `TELEGRAM`.*

### Scénario 3 – Retrouver les deux demandes côté conseiller

`advisor1` voit les demandes de `client1` (canaux Angular et Telegram), avec les compteurs du tableau de bord.

![Espace conseiller](captures/13.png)

![Liste complète côté API](captures/4.png)

### Scénario 4 – Traiter la demande Telegram et vérifier les mises à jour

Le conseiller accepte ou refuse en saisissant un **motif obligatoire**. Le tableau de bord se met à jour
(ici : 1 en attente, 1 acceptée, 1 refusée) :

![Espace conseiller après décision](captures/14.png)

![Tableau de bord (API)](captures/5.png)

Le client retrouve le nouveau statut et le motif dans son espace :

![Mes demandes de crédit](captures/12.png)

![GET /api/credits/mine](captures/6.png)

### Scénario 5 – Contrôle des droits côté API

Un utilisateur sans le rôle `ADVISOR` qui appelle `PUT /api/credits/{reference}/decision` reçoit un **403**
(`insufficient_scope`) :

![403 sur la décision](captures/3.png)

À vérifier et à illustrer :

- [ ] `client2` appelle `GET /api/credits/{reference}` sur une demande de `client1` → **403**
- [ ] un client appelle `GET /api/credits/dashboard` → **403**
- [ ] un client appelle `PUT /api/credits/{reference}/decision` → **403** (capture ci-dessus)

> 📸 *Captures à ajouter pour les deux premiers cas.*

### Scénario 6 – Dépôt Telegram interrompu avant confirmation

Démarrer un dépôt sur Telegram, **ne pas confirmer**, puis vérifier dans l'espace conseiller et en base qu'aucune
demande n'a été créée.

> 📸 *Capture à ajouter.*

### Scénario 7 – Notifications Kafka, arrêt du consommateur et rejeu

1. Arrêter le `notification-service`.
2. Prendre une décision sur une demande (conseiller).
3. Redémarrer le `notification-service` : le client voit sa notification dans Angular.
4. Rejouer le même événement (producteur console avec le même `eventId`, ou reset des offsets) : **aucun doublon**.

> 📸 *Captures à ajouter : console Kafka avec la clé affichée, notification dans Angular, nombre de notifications
> inchangé après le rejeu.*

## 10. Extension choisie

**Suivi des demandes via Telegram (outil MCP).** Le `credit-service` expose un outil MCP `getCreditRequests`
qui permet au client de consulter le statut de ses propres demandes depuis le chatbot.

```java
@McpTool(description = "Consulter les demandes de crédit d'un client")
public List<CreditRequest> getCreditRequests(
        @McpToolParam(description = "Identifiant du client") String ownerSub) { ... }
```

Côté API, l'endpoint correspondant est `GET /api/credits/bot/mine/{ownerSub}` :

![GET /api/credits/bot/mine/{ownerSub}](captures/7.png)

Le chatbot est accessible depuis Angular (page *Bot*) et depuis Telegram :

![Chatbot dans Angular](captures/15.png)

![Chatbot Telegram](captures/16.png)

## 11. Problèmes connus

- Le modèle local `qwen2.5:3b` gère mal le *tool calling* : la réponse du chatbot peut contenir des erreurs de
  formulation (devise, statut). Un modèle plus gros (`qwen2.5:7b`, `llama3.1:8b`) améliore nettement les résultats.
- Pour la démonstration, le chatbot utilise un client fixe (`ebank.demo-owner-sub`). Une vraie correspondance entre
  le `chatId` Telegram et le `sub` Keycloak reste à mettre en place.
- Le jeton Telegram est fourni par une variable ou une propriété et ne doit jamais être commité.

---

## 12. Index des captures

Toutes les captures sont dans le dossier [`captures/`](captures/).

| Fichier | Contenu | Section |
|---|---|---|
| `1.png` | Swagger : `POST /api/credits` (dépôt, canal ANGULAR, statut PENDING) | 9 – Scénario 1 |
| `2.png` | Swagger : `GET /api/credits/{reference}` | 9 – Scénario 1 |
| `3.png` | Swagger : `PUT /api/credits/{reference}/decision` refusé (403, `insufficient_scope`) | 9 – Scénario 5 |
| `4.png` | Swagger : `GET /api/credits` (toutes les demandes, côté conseiller) | 9 – Scénario 3 |
| `5.png` | Swagger : `GET /api/credits/dashboard` (compteurs et délai moyen) | 9 – Scénario 4 |
| `6.png` | Swagger : `GET /api/credits/mine` (demandes du client) | 9 – Scénario 4 |
| `7.png` | Swagger : `GET /api/credits/bot/mine/{ownerSub}` (appel du chatbot) | 10 |
| `8.png` | Swagger : liste des endpoints du `credit-controller` | 8 |
| `9.png` | Angular : formulaire de demande de crédit | 9 – Scénario 1 |
| `10.png` | Angular : étape de confirmation du dépôt | 9 – Scénario 1 |
| `11.png` | Angular : demande enregistrée avec sa référence | 9 – Scénario 1 |
| `12.png` | Angular : « Mes demandes de crédit » (client1) | 9 – Scénario 4 |
| `13.png` | Angular : espace conseiller avant décision | 9 – Scénario 3 |
| `14.png` | Angular : espace conseiller après refus d'une demande | 9 – Scénario 4 |
| `15.png` | Angular : page Bot (chatbot) | 10 |
| `16.png` | Telegram : conversation avec le bot, consultation des demandes | 10 |
| `17.png` | Keycloak : utilisateurs du realm `ebank` | 6 |
| `18.png` | Keycloak : rôles du realm (`ADVISOR`, `BOT`, `CLIENT`) | 6 |
| `accounts-swagger.jpg` | Swagger du service de comptes (8057) | 2 |
| `20.png` | Schéma d'architecture | 1 |
