# Cloud-Native Microservices Pipeline — Learning Guide

## Project Structure

```
cloud-native-pipeline/
├── services/                    # 3 Node.js microservices
│   ├── user-service/            # CRUD users (port 3001)
│   ├── order-service/           # Orders, calls user-service (port 3002)
│   └── notification-service/    # Fire-and-forget notifications (port 3003)
├── k8s/                         # Kubernetes manifests
│   └── base/                    # Deployments, Services, HPAs, Ingress
├── terraform/                   # Infrastructure as Code
│   ├── modules/                 # Reusable: VPC, EKS, ECR
│   └── environments/prod/       # Production config
├── .github/workflows/           # CI/CD pipeline
└── docker-compose.yml           # Local multi-service development
```

---

## How to Run Locally

```bash
# Run all tests
./scripts/test-all.sh

# Start all services
./scripts/run-local.sh

# Test the APIs
curl http://localhost:3001/health
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@test.com"}'
```

---

## How Each Piece Works

### 1. Microservices (services/)

Each service is a standalone Express.js app with:
- **Health endpoint** (`/health`) — Kubernetes uses this for liveness probes
- **Ready endpoint** (`/ready`) — Kubernetes uses this for readiness probes
- **Graceful shutdown** — Listens for SIGTERM, stops accepting connections, drains existing ones
- **Inter-service communication** — order-service calls user-service via HTTP

**Key concept:** Services are independent. Each can be deployed, scaled, and updated without affecting others.

### 2. Docker (Dockerfile)

Each service has a multi-stage Dockerfile:
- **Stage 1 (builder):** Install dependencies
- **Stage 2 (runtime):** Copy only production artifacts, run as non-root user

**Why multi-stage?** Smaller images (no dev tools), better security, faster deploys.

### 3. Kubernetes (k8s/)

Each service gets:
- **Deployment** — Manages pod replicas with rolling update strategy
- **Service** — Internal DNS name for service-to-service communication
- **HPA** — Auto-scales based on CPU/memory usage
- **Ingress** — Routes external traffic to the right service

**Zero-downtime rolling deployment:**
```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0    # Never kill old pods before new ones are ready
    maxSurge: 1          # Add 1 new pod at a time
```
Combined with readiness probes, traffic only goes to healthy pods.

### 4. Terraform (terraform/)

Provisions AWS infrastructure:
- **VPC** — Isolated network with public/private subnets
- **EKS** — Managed Kubernetes cluster
- **ECR** — Container image registry
- **NAT Gateway** — Private subnets can reach internet (pull images)

### 5. CI/CD (.github/workflows/)

Pipeline stages:
1. **Test** — Run unit tests for all services (parallel)
2. **Build & Push** — Build Docker images, push to ECR
3. **Deploy** — Update Kubernetes deployments with new image tag

---

## Learning Path (What to Study & In What Order)

### Phase 1: Foundations (Week 1-2)
Learn these BEFORE touching the infra:

1. **Node.js + Express basics** — Build REST APIs
   - Resource: https://expressjs.com/en/starter/installing.html
   - Exercise: Add a PUT endpoint to user-service

2. **Docker fundamentals**
   - Install Docker Desktop: https://docker.com/products/docker-desktop
   - Key commands: `docker build`, `docker run`, `docker ps`, `docker logs`
   - Exercise: Build and run user-service in Docker locally
   ```bash
   cd services/user-service
   docker build -t user-service .
   docker run -p 3001:3001 user-service
   ```

3. **Docker Compose** — Multi-container orchestration
   - Exercise: Run `docker compose up` and test all 3 services talking to each other

### Phase 2: Kubernetes (Week 3-4)
The core of orchestration:

1. **Install minikube** (local Kubernetes):
   ```bash
   brew install minikube
   minikube start
   ```

2. **Core K8s concepts to learn:**
   - Pod → smallest deployable unit (1+ containers)
   - Deployment → manages pod replicas, handles updates
   - Service → stable network endpoint for pods
   - Namespace → logical isolation

3. **Hands-on exercises:**
   ```bash
   # Deploy user-service locally
   kubectl apply -f k8s/base/namespace.yaml
   kubectl apply -f k8s/base/user-service.yaml
   kubectl get pods -n microservices
   kubectl logs -f deployment/user-service -n microservices
   ```

4. **Understand rolling updates:**
   ```bash
   # Watch pods during a deployment update
   kubectl get pods -n microservices -w
   # Trigger update by changing image
   kubectl set image deployment/user-service user-service=new-image:v2 -n microservices
   ```

5. **HPA (auto-scaling):**
   - Install metrics-server in minikube: `minikube addons enable metrics-server`
   - Watch scaling: `kubectl get hpa -n microservices -w`
   - Load test to trigger scaling: `while true; do curl localhost:3001/health; done`

### Phase 3: Terraform & AWS (Week 5-6)

1. **Terraform basics:**
   - Install: `brew install terraform`
   - Core workflow: `terraform init` → `plan` → `apply` → `destroy`
   - Start with something simple (an S3 bucket) before EKS

2. **AWS Account Setup:**
   - Create free tier account
   - Install AWS CLI: `brew install awscli`
   - Configure: `aws configure`

3. **Deploy EKS (this costs ~$0.10/hr for the cluster):**
   ```bash
   cd terraform/environments/prod
   # Edit the S3 backend bucket name first
   terraform init
   terraform plan
   terraform apply
   ```

4. **Connect kubectl to EKS:**
   ```bash
   aws eks update-kubeconfig --name microservices-prod --region us-east-1
   kubectl get nodes  # Should show your EKS nodes
   ```

### Phase 4: CI/CD (Week 7)

1. **GitHub Actions basics:**
   - Push this repo to GitHub
   - The workflow runs automatically on push to main
   - Watch it in the Actions tab

2. **Required secrets to set in GitHub:**
   - `AWS_ROLE_ARN` — IAM role for GitHub Actions (use OIDC federation)

---

## Key Concepts Explained

### Why Microservices?
- **Independent scaling** — notification-service gets more traffic? Scale just that one.
- **Independent deployment** — Fix a bug in orders without touching users.
- **Fault isolation** — If notifications crash, orders still work.

### Why Zero-Downtime Deployment?
- Old pods keep serving until new pods pass readiness checks
- `maxUnavailable: 0` means capacity never drops below current
- `terminationGracePeriodSeconds: 30` gives in-flight requests time to complete

### Why HPA?
- At 3 AM with 10 users: 2 pods is plenty
- At noon with 10,000 users: auto-scale to 10 pods
- Saves money, handles spikes automatically

### Why Terraform (not clicking in AWS console)?
- **Reproducible** — Same infra in dev/staging/prod
- **Version controlled** — See who changed what, when, why
- **Reviewable** — PR the infra change, review before applying
- **Destroyable** — `terraform destroy` removes everything cleanly

---

## Recommended Tools to Install

```bash
brew install docker
brew install minikube
brew install kubectl
brew install terraform
brew install awscli
brew install k9s          # Terminal UI for Kubernetes (amazing)
brew install helm         # Kubernetes package manager
```

---

## Cost Warning

Running this on AWS will cost money:
- EKS cluster: ~$0.10/hr ($72/month)
- EC2 nodes (t3.medium x3): ~$0.12/hr ($90/month)
- NAT Gateway: ~$0.045/hr ($32/month)

**Total: ~$200/month if left running**

For learning, use `minikube` locally (free) and only spin up EKS for a day to test the full pipeline, then `terraform destroy`.
