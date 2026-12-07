#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Fastkart — Phase I Docker Image Build, Tag & Push Script (Ubuntu / Linux)
# Tasks:
#   1. Build 6 separate container images (client + 5 backend microservices)
#   2. Rename/tag built images for Docker Hub (<dockerhub-user>/fastkart-<svc>)
#   3. Login & push tagged images to Docker Hub (when --push is passed)
#   4. Optional: Load/import images into local K8s (minikube/k3s/microk8s/kind)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

IMAGE_PREFIX="${IMAGE_PREFIX:-fastkart}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
DOCKERHUB_USER="${DOCKERHUB_USER:-maheshkumars772}"
VITE_API_URL="${VITE_API_URL:-/api/v1}"
PUSH_IMAGES="${PUSH_IMAGES:-false}"
RUNTIME_TARGET="none"
KIND_CLUSTER="${KIND_CLUSTER:-kind}"
NO_CACHE_FLAG=""

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Options:
  -p, --prefix <prefix>          Local image prefix (default: fastkart)
  -u, --dockerhub-user <user>    Docker Hub username for tagging/pushing (default: maheshkumars772)
  -t, --tag <tag>                Image tag (default: latest)
  --api-url <url>                Frontend VITE_API_URL build arg (default: /api/v1)
  --push                         Login to Docker Hub and push tagged images
                                 (reads DOCKERHUB_TOKEN or DOCKERHUB_PASSWORD env var, or prompts)
  --minikube                     Load images into Minikube
  --k3s                          Import images into k3s containerd
  --microk8s                     Import images into MicroK8s containerd
  --kind [cluster]               Load images into Kind cluster (default: kind)
  --no-cache                     Build Docker images without cache
  -h, --help                     Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -p|--prefix)
      IMAGE_PREFIX="$2"
      shift 2
      ;;
    -u|--dockerhub-user)
      DOCKERHUB_USER="$2"
      shift 2
      ;;
    -t|--tag)
      IMAGE_TAG="$2"
      shift 2
      ;;
    --api-url)
      VITE_API_URL="$2"
      shift 2
      ;;
    --push)
      PUSH_IMAGES="true"
      shift
      ;;
    --minikube)
      RUNTIME_TARGET="minikube"
      shift
      ;;
    --k3s)
      RUNTIME_TARGET="k3s"
      shift
      ;;
    --microk8s)
      RUNTIME_TARGET="microk8s"
      shift
      ;;
    --kind)
      RUNTIME_TARGET="kind"
      if [[ $# -gt 1 && "$2" != -* ]]; then
        KIND_CLUSTER="$2"
        shift 2
      else
        shift
      fi
      ;;
    --no-cache)
      NO_CACHE_FLAG="--no-cache"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker CLI is not installed or not in PATH." >&2
  exit 1
fi

BUILT_NAMES=()
LOCAL_IMAGES=()
DOCKERHUB_IMAGES=()

build_image() {
  local name="$1"
  local dockerfile="$2"
  local context="$3"
  shift 3
  local local_image="${IMAGE_PREFIX}/${name}:${IMAGE_TAG}"

  echo ""
  echo "======================================================================"
  echo "[Task 1/3] Building ${local_image}"
  echo "  Dockerfile : ${dockerfile}"
  echo "  Context    : ${context}"
  echo "======================================================================"

  docker build \
    ${NO_CACHE_FLAG} \
    -f "${dockerfile}" \
    -t "${local_image}" \
    "$@" \
    "${context}"

  BUILT_NAMES+=("${name}")
  LOCAL_IMAGES+=("${local_image}")
}

# ------------------------------------------------------------------------------
# Task 1: Build Frontend & Backend Microservice Images
# ------------------------------------------------------------------------------
build_image \
  "client" \
  "${ROOT_DIR}/client/Dockerfile" \
  "${ROOT_DIR}/client" \
  --build-arg "VITE_API_URL=${VITE_API_URL}"

build_image "auth-service"    "${ROOT_DIR}/server/Dockerfile.auth"    "${ROOT_DIR}/server"
build_image "catalog-service" "${ROOT_DIR}/server/Dockerfile.catalog" "${ROOT_DIR}/server"
build_image "cart-service"    "${ROOT_DIR}/server/Dockerfile.cart"    "${ROOT_DIR}/server"
build_image "order-service"   "${ROOT_DIR}/server/Dockerfile.order"   "${ROOT_DIR}/server"
build_image "payment-service" "${ROOT_DIR}/server/Dockerfile.payment" "${ROOT_DIR}/server"

# ------------------------------------------------------------------------------
# Task 2: Rename / Tag Built Images for Docker Hub
# ------------------------------------------------------------------------------
echo ""
echo "======================================================================"
echo "[Task 2/3] Tagging images for Docker Hub user '${DOCKERHUB_USER}'"
echo "======================================================================"
for i in "${!LOCAL_IMAGES[@]}"; do
  local_img="${LOCAL_IMAGES[$i]}"
  svc_name="${BUILT_NAMES[$i]}"
  hub_img="${DOCKERHUB_USER}/fastkart-${svc_name}:${IMAGE_TAG}"

  docker tag "${local_img}" "${hub_img}"
  DOCKERHUB_IMAGES+=("${hub_img}")
  echo "  ${local_img} -> ${hub_img}"
done

# ------------------------------------------------------------------------------
# Task 3: Login & Push Tagged Images to Docker Hub
# ------------------------------------------------------------------------------
if [[ "${PUSH_IMAGES}" == "true" ]]; then
  echo ""
  echo "======================================================================"
  echo "[Task 3/3] Pushing images to Docker Hub (${DOCKERHUB_USER})"
  echo "======================================================================"

  DOCKERHUB_SECRET="${DOCKERHUB_TOKEN:-${DOCKERHUB_PASSWORD:-}}"
  if [[ -n "${DOCKERHUB_SECRET}" ]]; then
    printf '%s\n' "${DOCKERHUB_SECRET}" | docker login -u "${DOCKERHUB_USER}" --password-stdin
  else
    read -rsp "Docker Hub password/token for '${DOCKERHUB_USER}' (Enter to reuse existing login): " INPUT_SECRET
    echo ""
    if [[ -n "${INPUT_SECRET}" ]]; then
      printf '%s\n' "${INPUT_SECRET}" | docker login -u "${DOCKERHUB_USER}" --password-stdin
    fi
  fi

  for hub_img in "${DOCKERHUB_IMAGES[@]}"; do
    echo "Pushing ${hub_img}..."
    docker push "${hub_img}"
  done
fi

# Optional: Load/Import into local Ubuntu Kubernetes runtime
case "${RUNTIME_TARGET}" in
  minikube)
    echo ""
    echo "Loading images into Minikube..."
    for img in "${DOCKERHUB_IMAGES[@]}"; do
      minikube image load "${img}"
    done
    ;;
  k3s)
    echo ""
    echo "Importing images into k3s containerd..."
    for img in "${DOCKERHUB_IMAGES[@]}"; do
      docker save "${img}" | sudo k3s ctr images import -
    done
    ;;
  microk8s)
    echo ""
    echo "Importing images into MicroK8s containerd..."
    for img in "${DOCKERHUB_IMAGES[@]}"; do
      docker save "${img}" | sudo microk8s ctr image import -
    done
    ;;
  kind)
    echo ""
    echo "Loading images into Kind cluster '${KIND_CLUSTER}'..."
    for img in "${DOCKERHUB_IMAGES[@]}"; do
      kind load docker-image "${img}" --name "${KIND_CLUSTER}"
    done
    ;;
  none)
    ;;
esac

echo ""
echo "======================================================================"
echo "Phase I Complete"
echo "Local images:"
for img in "${LOCAL_IMAGES[@]}"; do
  echo "  - ${img}"
done
echo "Docker Hub tagged images:"
for img in "${DOCKERHUB_IMAGES[@]}"; do
  echo "  - ${img}"
done
echo "======================================================================"
