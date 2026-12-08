# Running KAI on a developer's machine with the real AI (README, "Running the hosted version locally").
# Created only when local_dev_users names someone.
#
# A local run acts as its own service account with its own uploads bucket. That account has no role on
# the hosted bucket, the database or the secrets, so a local experiment cannot reach what the hosted
# app stores. It shares only Gemini (same project, same bill) and the converter, which keeps nothing.

locals {
  local_dev = length(var.local_dev_users) > 0 ? 1 : 0
}

resource "google_service_account" "local" {
  count        = local.local_dev
  project      = var.project_id
  account_id   = "${local.name_prefix}-local"
  display_name = "KAI ${var.environment} local runs"

  depends_on = [google_project_service.required]
}

# The named developers may act as it. Nobody holds a key for it.
resource "google_service_account_iam_member" "local_dev_users" {
  for_each           = toset(var.local_dev_users)
  service_account_id = google_service_account.local[0].name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = "user:${each.value}"
}

# Files from local runs. Nobody tidies these by hand, so they go after 30 days.
resource "google_storage_bucket" "uploads_local" {
  count                       = local.local_dev
  project                     = var.project_id
  name                        = "${var.project_id}-kai-uploads-local"
  location                    = upper(var.region)
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = true
  labels                      = local.labels

  lifecycle_rule {
    condition {
      age = 30
    }
    action {
      type = "Delete"
    }
  }

  depends_on = [google_project_service.required]
}

resource "google_storage_bucket_iam_member" "local_uploads" {
  count  = local.local_dev
  bucket = google_storage_bucket.uploads_local[0].name
  role   = "roles/storage.objectUser"
  member = google_service_account.local[0].member
}

resource "google_project_iam_member" "local_ai_user" {
  count   = local.local_dev
  project = var.project_id
  role    = "roles/aiplatform.user"
  member  = google_service_account.local[0].member
}

resource "google_cloud_run_v2_service_iam_member" "local_invokes_converter" {
  count    = local.local_dev
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.converter.name
  role     = "roles/run.invoker"
  member   = google_service_account.local[0].member
}

# The three values a local run's .env.local needs (terraform output).
output "local_service_account" {
  value = one(google_service_account.local[*].email)
}

output "local_uploads_bucket" {
  value = one(google_storage_bucket.uploads_local[*].name)
}

output "converter_url" {
  value = google_cloud_run_v2_service.converter.uri
}
