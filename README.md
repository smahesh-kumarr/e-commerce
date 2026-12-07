# Fastkart — Cloud-Native E-Commerce Platform

A full-stack, cloud-native e-commerce platform featuring catalog browsing, cart & order management, and a simulated card/UPI QR payment gateway — containerized into independent microservice Docker images and deployed to Kubernetes with ConfigMaps, Secrets, health probes, rolling updates, NodePort exposure, and Ingress routing.

---

## Project Structure

```text
E_commerce/
├── client/                              # Frontend (React 18 + Vite + Tailwind CSS + Zustand)
│   ├── nginx/
│   │   ├── 15-dns-resolver.envsh        # Auto-detects container DNS resolver (/etc/resolv.conf)
│   │   └── default.conf.template        # Nginx SPA fallback + /api/v1/* reverse proxy to backend services
│   ├── src/
│   │   ├── components/                  # Navbar, CartDrawer, ProductCard, QrPaymentPanel, Route guards
│   │   ├── pages/                       # Login, Register, Catalog, ProductDetail, Cart, Checkout, Orders, Admin
│   │   ├── services/api.js              # Axios client with JWT interceptor & 401 auto-logout
│   │   ├── store/                       # Zustand stores (auth, cart, theme, toast)
│   │   └── utils/format.js              # INR currency, date, card formatting, UUID helper
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile                       # Multi-stage Vite build -> Nginx 1.27 Alpine (:80)
│   └── package.json
├── server/                              # Backend Microservices (Node.js 20 + Express + Mongoose)
│   ├── src/
│   │   ├── services/
│   │   │   ├── auth-service/            # JWT auth & user profile (/api/v1/auth)
│   │   │   ├── catalog-service/         # Product catalog & stock management (/api/v1/products)
│   │   │   ├── cart-service/            # Shopping bag & totals (/api/v1/cart)
│   │   │   ├── order-service/           # Idempotent orders & fulfillment lifecycle (/api/v1/orders)
│   │   │   └── payment-service/         # Simulated Card & UPI QR gateway (/api/v1/payments)
│   │   ├── shared/                      # Config (SERVICE_NAME), DB connector, logger, errors, middleware
│   │   ├── scripts/seed.js              # Seeds 24 products + demo customer/admin accounts
│   │   ├── app.js                       # Express app, /health & /ready probes, per-service route mounting
│   │   └── server.js                    # HTTP server & SIGTERM/SIGINT graceful shutdown
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile.auth                  # Auth service image (SERVICE_NAME=auth-service, :5001)
│   ├── Dockerfile.catalog               # Catalog service image (SERVICE_NAME=catalog-service, :5002)
│   ├── Dockerfile.cart                  # Cart service image (SERVICE_NAME=cart-service, :5003)
│   ├── Dockerfile.order                 # Order service image (SERVICE_NAME=order-service, :5004)
│   ├── Dockerfile.payment               # Payment service image (SERVICE_NAME=payment-service, :5005)
│   └── package.json
├── k8s/                                 # Kubernetes Manifests (Phase II)
│   ├── 00-namespace.yaml                # Namespace: fastkart
│   ├── 01-configmap.yaml                # Non-secret env vars & K8s FQDN service URLs
│   ├── 02-secret.yaml                   # MongoDB credentials, MONGODB_URI & JWT_SECRET
│   ├── 03-mongodb.yaml                  # MongoDB 4.4 (hostPath /var/lib/fastkart-mongodb) + Service
│   ├── 04-seed-job.yaml                 # One-off Job running src/scripts/seed.js
│   ├── 05-auth-service.yaml             # Auth Deployment (2 replicas) + ClusterIP Service (:5001)
│   ├── 06-catalog-service.yaml          # Catalog Deployment (2 replicas) + ClusterIP Service (:5002)
│   ├── 07-cart-service.yaml             # Cart Deployment (2 replicas) + ClusterIP Service (:5003)
│   ├── 08-order-service.yaml            # Order Deployment (2 replicas) + ClusterIP Service (:5004)
│   ├── 09-payment-service.yaml          # Payment Deployment (2 replicas) + ClusterIP Service (:5005)
│   ├── 10-client.yaml                   # Frontend Deployment (2 replicas) + NodePort Service (:30080)
│   └── 11-ingress.yaml                  # Nginx Ingress routing /api/v1/* and /
├── scripts/
│   ├── build-images.sh                  # Phase I: Build, tag, and push all 6 Docker images
│   └── deploy-k8s.sh                    # Phase II: Deploy, seed, verify, and tear down K8s stack
├── .gitattributes                       # Enforces LF line endings for .sh and .envsh scripts
├── .gitignore
├── api.http                             # VS Code REST Client collection
└── postman_collection.json              # Postman v2.1 collection
```

---

## Architecture & Cloud-Native Patterns

- **Per-Service Container Isolation:** Setting `SERVICE_NAME` in `server/src/app.js` mounts only that microservice's `/api/v1/*` routes and reports its active service name on `/health` and `/ready`. Locally (`SERVICE_NAME=all` or unset), all 5 modules run together on port `5000`.
- **Same-Origin API Proxy on Frontend:** `client` is built with `VITE_API_URL=/api/v1` and Nginx proxies `/api/v1/{auth,products,cart,orders,payments}` to each Kubernetes microservice via internal FQDNs (`*.fastkart.svc.cluster.local`). This works seamlessly over **NodePort** without CORS issues or hardcoded VM IPs, and also works directly behind **Ingress**.
- **Stateless JWT Auth:** Bearer tokens only (`auth_token`), zero server-side sessions.
- **Health & Readiness Probes:** Backend services expose `GET /health` (liveness) and `GET /ready` (pings MongoDB); frontend Nginx exposes `GET /nginx-health`.
- **Idempotent Checkout & Payments:** `Idempotency-Key` headers on `POST /api/v1/orders` and `POST /api/v1/payments/simulate` prevent duplicate orders or charges on retries.
- **Observability & Graceful Shutdown:** `X-Request-Id` correlation headers, structured JSON request logs, and `SIGTERM`/`SIGINT` connection draining.

---

## Phase I — Dockerization & Image Build

### Images Built

Each service is built into an independent multi-stage Alpine container image:

| Service | Dockerfile | Local Image Tag | Docker Hub Tag (Default) | Port | Routes / Role |
| --- | --- | --- | --- | --- | --- |
| **client** | `client/Dockerfile` | `fastkart/client:latest` | `maheshkumars772/fastkart-client:latest` | `80` | React SPA + Nginx `/api/v1/*` proxy |
| **auth-service** | `server/Dockerfile.auth` | `fastkart/auth-service:latest` | `maheshkumars772/fastkart-auth-service:latest` | `5001` | `/api/v1/auth`, `/health`, `/ready` |
| **catalog-service** | `server/Dockerfile.catalog` | `fastkart/catalog-service:latest` | `maheshkumars772/fastkart-catalog-service:latest` | `5002` | `/api/v1/products`, `/health`, `/ready` |
| **cart-service** | `server/Dockerfile.cart` | `fastkart/cart-service:latest` | `maheshkumars772/fastkart-cart-service:latest` | `5003` | `/api/v1/cart`, `/health`, `/ready` |
| **order-service** | `server/Dockerfile.order` | `fastkart/order-service:latest` | `maheshkumars772/fastkart-order-service:latest` | `5004` | `/api/v1/orders`, `/health`, `/ready` |
| **payment-service** | `server/Dockerfile.payment` | `fastkart/payment-service:latest` | `maheshkumars772/fastkart-payment-service:latest` | `5005` | `/api/v1/payments`, `/health`, `/ready` |

### Running the Build Script (`scripts/build-images.sh`)

On your Ubuntu VM:

```bash
chmod +x scripts/build-images.sh

# 1. Build and tag all 6 images locally
./scripts/build-images.sh

# 2. Build, tag, log in to Docker Hub, and push all 6 images
export DOCKERHUB_TOKEN="<your-dockerhub-pat-or-password>"
./scripts/build-images.sh --push
# (If DOCKERHUB_TOKEN is omitted, --push prompts securely for your password/PAT)
```

#### Additional `build-images.sh` Options

| Flag | Description |
| --- | --- |
| `-u, --dockerhub-user <user>` | Override Docker Hub username (default: `maheshkumars772`) |
| `-t, --tag <tag>` | Override image tag (default: `latest`) |
| `-p, --prefix <prefix>` | Override local image prefix (default: `fastkart`) |
| `--api-url <url>` | Override frontend `VITE_API_URL` build arg (default: `/api/v1`) |
| `--push` | Authenticate via `docker login --password-stdin` and push all 6 images |
| `--minikube` | Load built images directly into Minikube |
| `--k3s` | Import built images directly into `k3s` containerd |
| `--microk8s` | Import built images directly into MicroK8s containerd |
| `--kind [cluster]` | Load built images into a Kind cluster |
| `--no-cache` | Force clean rebuild without Docker cache |

---

### Using Your Own Docker Hub Username / Image Tag

If someone else clones this repo and wants to push images to **their own Docker Hub account** (or use a version tag like `v1.0.0` instead of `latest`):

#### 1. Update Script Arguments (or Defaults in `scripts/build-images.sh`)
Pass `-u` and `-t` when running the script:

```bash
./scripts/build-images.sh -u <your-dockerhub-username> -t v1.0.0 --push
```

Or change the defaults permanently in `scripts/build-images.sh` (lines 19–20):
```bash
IMAGE_TAG="${IMAGE_TAG:-v1.0.0}"
DOCKERHUB_USER="${DOCKERHUB_USER:-<your-dockerhub-username>}"
```

#### 2. Update `image:` Fields in the Kubernetes Manifests (`k8s/`)
Every deployment and job manifest references the Docker Hub image directly. Update the `image:` line in these **7 files**:

| File | Field to Update |
| --- | --- |
| `k8s/04-seed-job.yaml` | `image: <your-user>/fastkart-catalog-service:<tag>` |
| `k8s/05-auth-service.yaml` | `image: <your-user>/fastkart-auth-service:<tag>` |
| `k8s/06-catalog-service.yaml` | `image: <your-user>/fastkart-catalog-service:<tag>` |
| `k8s/07-cart-service.yaml` | `image: <your-user>/fastkart-cart-service:<tag>` |
| `k8s/08-order-service.yaml` | `image: <your-user>/fastkart-order-service:<tag>` |
| `k8s/09-payment-service.yaml` | `image: <your-user>/fastkart-payment-service:<tag>` |
| `k8s/10-client.yaml` | `image: <your-user>/fastkart-client:<tag>` |

Quick bulk-replace on Linux/Ubuntu:
```bash
sed -i 's|maheshkumars772/|<your-dockerhub-username>/|g' k8s/*.yaml
# Optional: if changing tag from :latest to :v1.0.0
sed -i 's|:latest|:v1.0.0|g' k8s/*.yaml
```

---

## Phase II — Kubernetes Deployment

### What Was Built in `k8s/`

| File | Resource(s) | Details |
| --- | --- | --- |
| `k8s/00-namespace.yaml` | `Namespace` | `fastkart` |
| `k8s/01-configmap.yaml` | `ConfigMap` (`fastkart-config`) | `NODE_ENV`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, rate limits, and internal FQDNs (`http://<svc>.fastkart.svc.cluster.local:<port>`) for Nginx upstream proxying |
| `k8s/02-secret.yaml` | `Secret` (`fastkart-secret`) | MongoDB root credentials, `MONGODB_URI`, and `JWT_SECRET` |
| `k8s/03-mongodb.yaml` | `Deployment`, `Service` | `mongo:4.4` (AVX-free for VirtualBox VMs) with local `hostPath` (`/var/lib/fastkart-mongodb`), `mongo` ping probes, and `ClusterIP` on `:27017` |
| `k8s/04-seed-job.yaml` | `Job` (`fastkart-db-seed`) | Runs `node src/scripts/seed.js` once MongoDB is ready |
| `k8s/05-auth-service.yaml` | `Deployment`, `Service` | 2 replicas, non-root UID `1000`, `/health` & `/ready` probes, `ClusterIP :5001` |
| `k8s/06-catalog-service.yaml` | `Deployment`, `Service` | 2 replicas, non-root UID `1000`, `/health` & `/ready` probes, `ClusterIP :5002` |
| `k8s/07-cart-service.yaml` | `Deployment`, `Service` | 2 replicas, non-root UID `1000`, `/health` & `/ready` probes, `ClusterIP :5003` |
| `k8s/08-order-service.yaml` | `Deployment`, `Service` | 2 replicas, non-root UID `1000`, `/health` & `/ready` probes, `ClusterIP :5004` |
| `k8s/09-payment-service.yaml` | `Deployment`, `Service` | 2 replicas, non-root UID `1000`, `/health` & `/ready` probes, `ClusterIP :5005` |
| `k8s/10-client.yaml` | `Deployment`, `Service` | 2 replicas, `imagePullPolicy: Always`, `/nginx-health` probes, **`NodePort :30080`** |
| `k8s/11-ingress.yaml` | `Ingress` (`fastkart-ingress`) | `ingressClassName: nginx` routing `/api/v1/*` directly to backend Services and `/` to `client` |

### Deploying to Your Ubuntu Kubernetes Cluster (`scripts/deploy-k8s.sh`)

> **Note for single-node `kubeadm` master VMs:** If pods stay `Pending` with `node(s) had untolerated taint`, remove the control-plane taint once:
> ```bash
> kubectl taint nodes --all node-role.kubernetes.io/control-plane-
> ```

Run the deployment script:

```bash
chmod +x scripts/deploy-k8s.sh

# Full deployment (Namespace -> Config/Secret -> MongoDB -> Seed Job -> Microservices -> Client NodePort -> Ingress)
./scripts/deploy-k8s.sh
```

Other `deploy-k8s.sh` options:
```bash
./scripts/deploy-k8s.sh --skip-seed      # Deploy without re-running the DB seed Job
./scripts/deploy-k8s.sh --skip-ingress   # Skip applying k8s/11-ingress.yaml
./scripts/deploy-k8s.sh --status         # Show all resources and the NodePort browser URL
./scripts/deploy-k8s.sh --delete         # Delete the entire fastkart namespace
```

### Accessing the Application

1. **Via NodePort (works immediately on any VM):**
   Open `http://<VM-IP>:30080` in your browser (e.g., `http://10.0.2.15:30080`).
   If using Minikube:
   ```bash
   minikube service client -n fastkart --url
   ```
2. **Via `kubectl port-forward` (from your local machine or SSH tunnel):**
   ```bash
   kubectl port-forward -n fastkart svc/client 8080:80 --address 0.0.0.0
   # Open http://<VM-IP>:8080
   ```
3. **Via Ingress (if an NGINX Ingress Controller is installed):**
   Access `http://<INGRESS-IP>/` and `http://<INGRESS-IP>/api/v1/...`.

---

## Helpful Kubernetes Commands

### Inspect Cluster Components
```bash
# All Fastkart resources in one view
kubectl get all -n fastkart

# Detailed pod placement, IPs, and node assignment
kubectl get pods -n fastkart -o wide

# ConfigMap, Secret, and Ingress
kubectl get configmap,secret,ingress -n fastkart

# Describe a specific pod (check events, probes, image pulls)
kubectl describe pod -n fastkart <pod-name>
```

### View Logs
```bash
# Database seed job logs
kubectl logs -n fastkart job/fastkart-db-seed

# Follow logs for any microservice
kubectl logs -f -n fastkart -l app=auth-service
kubectl logs -f -n fastkart -l app=catalog-service
kubectl logs -f -n fastkart -l app=cart-service
kubectl logs -f -n fastkart -l app=order-service
kubectl logs -f -n fastkart -l app=payment-service
kubectl logs -f -n fastkart -l app=client
kubectl logs -f -n fastkart -l app=mongodb
```

### Access / Shell Into Pods
```bash
# Open a shell inside a backend microservice pod
kubectl exec -it -n fastkart deploy/auth-service -- sh
kubectl exec -it -n fastkart deploy/catalog-service -- sh

# Open a shell inside the Nginx frontend pod & check built assets
kubectl exec -it -n fastkart deploy/client -- sh
kubectl exec -n fastkart deploy/client -- ls /usr/share/nginx/html/assets

# Connect to MongoDB shell inside the mongodb pod
kubectl exec -it -n fastkart deploy/mongodb -- \
  mongo -u fastkart_admin -p FastkartMongoSecret2026 --authenticationDatabase admin cloud_ecommerce

# Test a backend health endpoint directly from inside a pod
kubectl exec -n fastkart deploy/client -- wget -qO- http://auth-service:5001/health
kubectl exec -n fastkart deploy/client -- wget -qO- http://catalog-service:5002/ready
```

### Scale, Restart & Re-Seed
```bash
# Scale a microservice
kubectl scale deployment/catalog-service -n fastkart --replicas=3

# Restart a deployment (e.g., after updating ConfigMap or pushing a new image)
kubectl rollout restart deployment/client -n fastkart
kubectl rollout status deployment/client -n fastkart

# Re-run the database seed job
kubectl delete job fastkart-db-seed -n fastkart --ignore-not-found
kubectl apply -f k8s/04-seed-job.yaml
```

---

## Local Development (Without Docker / Kubernetes)

### Prerequisites
- Node.js 18+ (tested with Node 20/22)
- Local MongoDB on `mongodb://127.0.0.1:27017`

### Setup & Run
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env

# Terminal 1 — Backend (runs all 5 services as modular monolith on :5000)
cd server
npm install
npm run seed
npm run dev

# Terminal 2 — Frontend (:5173)
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials & Simulated Payments

### Seeded Accounts
| Role | Email | Password |
| --- | --- | --- |
| **Customer** | `user@demo.com` | `User@123` |
| **Admin** | `admin@demo.com` | `Admin@123` |

### Simulated Payment Gateway
- **UPI QR:** Select `Always Succeeds`, `Random (85%)`, or `Always Fails` directly in the checkout QR panel.
- **Test Cards:**
  - `4242 4242 4242 4242` — Always succeeds
  - `4000 0000 0000 0002` — Always fails
  - Any other valid 16-digit card — ~85% approval / ~15% decline rate

---

## API Endpoint Reference

All API routes return a consistent envelope: `{ "success": boolean, "data": object | null, "error": object | null }`.

| Service | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| Probes | `GET` | `/health` | Public | Liveness check |
| Probes | `GET` | `/ready` | Public | Readiness check (pings MongoDB) |
| Auth | `POST` | `/api/v1/auth/register` | Public | Register a new customer |
| Auth | `POST` | `/api/v1/auth/login` | Public | Login & issue JWT |
| Auth | `GET` | `/api/v1/auth/me` | JWT | Get authenticated user profile |
| Catalog | `GET` | `/api/v1/products` | Public | List products (`search`, `category`, `sort`, `page`, `limit`) |
| Catalog | `GET` | `/api/v1/products/:id` | Public | Get product details |
| Catalog | `POST` | `/api/v1/products` | Admin | Create a product |
| Catalog | `PUT` | `/api/v1/products/:id` | Admin | Update a product |
| Catalog | `DELETE` | `/api/v1/products/:id` | Admin | Delete a product |
| Cart | `GET` | `/api/v1/cart` | JWT | Get hydrated user cart & totals |
| Cart | `POST` | `/api/v1/cart/items` | JWT | Add item to cart |
| Cart | `PATCH` | `/api/v1/cart/items/:productId` | JWT | Update item quantity (`0` removes) |
| Cart | `DELETE` | `/api/v1/cart/items/:productId` | JWT | Remove item from cart |
| Cart | `DELETE` | `/api/v1/cart` | JWT | Clear cart |
| Orders | `POST` | `/api/v1/orders` | JWT | Create order snapshot from cart (`Idempotency-Key`) |
| Orders | `GET` | `/api/v1/orders` | JWT | List current user's orders |
| Orders | `GET` | `/api/v1/orders/:id` | JWT | Get order detail & status history |
| Orders | `GET` | `/api/v1/orders/admin/all` | Admin | List all orders |
| Orders | `PATCH` | `/api/v1/orders/:id/status` | Admin | Transition status (`PAID -> SHIPPED -> DELIVERED`) |
| Payments | `POST` | `/api/v1/payments/simulate` | JWT | Simulated gateway (`Idempotency-Key`, 1.5s delay) |
