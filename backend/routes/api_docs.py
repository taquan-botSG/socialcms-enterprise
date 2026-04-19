"""OpenAPI/Swagger documentation endpoint."""
from flask import Blueprint, jsonify, render_template_string

api_docs_bp = Blueprint("api_docs", __name__, url_prefix="/api")

OPENAPI_SPEC = {
    "openapi": "3.0.3",
    "info": {
        "title": "SocialCMS API",
        "version": "4.0.0",
        "description": "Enterprise Social Media Management Platform API - Complete feature parity with Sprout Social",
        "contact": {"name": "SocialCMS Support", "email": "api@socialcms.app"},
        "license": {"name": "MIT"},
    },
    "servers": [
        {"url": "/api", "description": "Current server"},
    ],
    "tags": [
        {"name": "auth", "description": "Authentication endpoints"},
        {"name": "posts", "description": "Social media post management"},
        {"name": "drafts", "description": "Draft management"},
        {"name": "analytics", "description": "Analytics & metrics"},
        {"name": "white-label", "description": "White-label branding configuration"},
        {"name": "agency", "description": "Agency & client management"},
        {"name": "permissions", "description": "Granular permission matrix"},
        {"name": "compliance", "description": "GDPR & compliance rules"},
        {"name": "webhooks", "description": "Webhook management & delivery"},
        {"name": "security", "description": "2FA, IP whitelist, SAML/SSO"},
        {"name": "calendar-share", "description": "Calendar sharing links"},
        {"name": "benchmarks", "description": "Industry performance benchmarks"},
        {"name": "mobile", "description": "Mobile app API endpoints"},
        {"name": "search", "description": "Advanced search & smart filters"},
    ],
    "components": {
        "securitySchemes": {
            "bearerAuth": {
                "type": "http",
                "scheme": "bearer",
                "bearerFormat": "JWT",
                "description": "JWT token from /api/auth/login",
            }
        },
        "schemas": {
            "Error": {
                "type": "object",
                "properties": {
                    "error": {"type": "string"},
                    "code": {"type": "string"},
                },
            },
            "WhiteLabelConfig": {
                "type": "object",
                "properties": {
                    "brand_name": {"type": "string"},
                    "primary_color": {"type": "string", "example": "#3b5bdb"},
                    "custom_domain": {"type": "string"},
                    "custom_css": {"type": "string"},
                },
            },
            "Agency": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "name": {"type": "string"},
                    "billing_plan": {"type": "string", "enum": ["starter", "agency", "enterprise"]},
                    "max_clients": {"type": "integer"},
                },
            },
            "Webhook": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "name": {"type": "string"},
                    "url": {"type": "string", "format": "uri"},
                    "events": {"type": "array", "items": {"type": "string"}},
                    "is_active": {"type": "boolean"},
                },
            },
        },
    },
    "security": [{"bearerAuth": []}],
    "paths": {
        # Auth
        "/auth/login": {
            "post": {
                "tags": ["auth"], "summary": "Login",
                "requestBody": {
                    "content": {"application/json": {"schema": {
                        "type": "object",
                        "properties": {
                            "email": {"type": "string", "format": "email"},
                            "password": {"type": "string"},
                        },
                    }}}
                },
                "responses": {
                    "200": {"description": "JWT access token"},
                    "401": {"description": "Invalid credentials"},
                },
                "security": [],
            }
        },
        "/auth/register": {
            "post": {
                "tags": ["auth"], "summary": "Register new user",
                "security": [],
                "responses": {"201": {"description": "User created"}, "409": {"description": "Email exists"}},
            }
        },
        # White-label
        "/white-label": {
            "get": {"tags": ["white-label"], "summary": "Get branding config",
                    "responses": {"200": {"description": "White-label configuration"}}},
            "put": {"tags": ["white-label"], "summary": "Update branding config",
                    "responses": {"200": {"description": "Config updated"}}},
        },
        "/white-label/css": {
            "get": {"tags": ["white-label"], "summary": "Get generated CSS variables",
                    "security": [], "responses": {"200": {"description": "CSS text"}}},
        },
        "/white-label/verify-domain": {
            "post": {"tags": ["white-label"], "summary": "Verify custom domain",
                     "responses": {"200": {"description": "Domain verified"}}},
        },
        # Agency
        "/agency": {
            "get": {"tags": ["agency"], "summary": "List agencies"},
            "post": {"tags": ["agency"], "summary": "Create agency"},
        },
        "/agency/{id}": {
            "get": {"tags": ["agency"], "summary": "Get agency"},
            "put": {"tags": ["agency"], "summary": "Update agency"},
            "delete": {"tags": ["agency"], "summary": "Delete agency"},
        },
        "/agency/{id}/clients": {
            "get": {"tags": ["agency"], "summary": "List clients"},
            "post": {"tags": ["agency"], "summary": "Add client"},
        },
        "/agency/{id}/stats": {
            "get": {"tags": ["agency"], "summary": "Agency statistics"},
        },
        # Permissions
        "/permissions/definitions": {
            "get": {"tags": ["permissions"], "summary": "List all 50+ permissions"},
        },
        "/permissions/roles": {
            "get": {"tags": ["permissions"], "summary": "List custom roles"},
            "post": {"tags": ["permissions"], "summary": "Create custom role"},
        },
        "/permissions/roles/templates": {
            "get": {"tags": ["permissions"], "summary": "Get default role templates"},
        },
        "/permissions/check": {
            "post": {"tags": ["permissions"], "summary": "Check if user has permission"},
        },
        # Compliance
        "/compliance/rules": {
            "get": {"tags": ["compliance"], "summary": "List compliance rules"},
            "post": {"tags": ["compliance"], "summary": "Create compliance rule"},
        },
        "/compliance/rules/{id}/run": {
            "post": {"tags": ["compliance"], "summary": "Run compliance rule"},
        },
        "/compliance/archives": {
            "get": {"tags": ["compliance"], "summary": "List archived content"},
            "post": {"tags": ["compliance"], "summary": "Archive content"},
        },
        "/compliance/gdpr/export": {
            "post": {"tags": ["compliance"], "summary": "Request GDPR data export"},
        },
        "/compliance/gdpr/delete": {
            "post": {"tags": ["compliance"], "summary": "GDPR right-to-erasure request"},
        },
        "/compliance/dashboard": {
            "get": {"tags": ["compliance"], "summary": "Compliance dashboard"},
        },
        # Webhooks
        "/webhooks": {
            "get": {"tags": ["webhooks"], "summary": "List webhooks"},
            "post": {"tags": ["webhooks"], "summary": "Create webhook"},
        },
        "/webhooks/events": {
            "get": {"tags": ["webhooks"], "summary": "List available webhook events"},
        },
        "/webhooks/{id}": {
            "get": {"tags": ["webhooks"], "summary": "Get webhook"},
            "put": {"tags": ["webhooks"], "summary": "Update webhook"},
            "delete": {"tags": ["webhooks"], "summary": "Delete webhook"},
        },
        "/webhooks/{id}/test": {
            "post": {"tags": ["webhooks"], "summary": "Send test webhook"},
        },
        "/webhooks/{id}/deliveries": {
            "get": {"tags": ["webhooks"], "summary": "List delivery history"},
        },
        "/webhooks/{id}/deliveries/{delivery_id}/retry": {
            "post": {"tags": ["webhooks"], "summary": "Retry failed delivery"},
        },
        # Security
        "/security/2fa/status": {
            "get": {"tags": ["security"], "summary": "Get 2FA status"},
        },
        "/security/2fa/enroll": {
            "post": {"tags": ["security"], "summary": "Enroll in 2FA"},
        },
        "/security/2fa/verify": {
            "post": {"tags": ["security"], "summary": "Verify 2FA code (complete enrollment)"},
        },
        "/security/2fa/validate": {
            "post": {"tags": ["security"], "summary": "Validate code during login"},
        },
        "/security/2fa/disable": {
            "post": {"tags": ["security"], "summary": "Disable 2FA"},
        },
        "/security/ip-whitelist": {
            "get": {"tags": ["security"], "summary": "List IP whitelist"},
            "post": {"tags": ["security"], "summary": "Add IP to whitelist"},
        },
        "/security/saml": {
            "get": {"tags": ["security"], "summary": "Get SAML config"},
            "put": {"tags": ["security"], "summary": "Update SAML config"},
        },
        "/security/saml/test": {
            "post": {"tags": ["security"], "summary": "Test SAML connection"},
        },
        "/security/audit-log": {
            "get": {"tags": ["security"], "summary": "Get security audit log"},
        },
        # Calendar share
        "/calendar-share": {
            "get": {"tags": ["calendar-share"], "summary": "List share links"},
            "post": {"tags": ["calendar-share"], "summary": "Create share link"},
        },
        "/calendar-share/view/{token}": {
            "get": {"tags": ["calendar-share"], "summary": "View shared calendar (public)"},
        },
        # Benchmarks
        "/benchmarks": {
            "get": {"tags": ["benchmarks"], "summary": "Get industry benchmarks"},
        },
        "/benchmarks/industries": {
            "get": {"tags": ["benchmarks"], "summary": "List available industries"},
        },
        "/benchmarks/scorecard": {
            "get": {"tags": ["benchmarks"], "summary": "Get performance scorecard"},
        },
        "/benchmarks/compare": {
            "post": {"tags": ["benchmarks"], "summary": "Compare across industries"},
        },
        # Mobile
        "/mobile/register-device": {
            "post": {"tags": ["mobile"], "summary": "Register mobile device"},
        },
        "/mobile/dashboard": {
            "get": {"tags": ["mobile"], "summary": "Mobile dashboard (condensed)"},
        },
        "/mobile/posts/quick-create": {
            "post": {"tags": ["mobile"], "summary": "Quick post creation"},
        },
        "/mobile/analytics/summary": {
            "get": {"tags": ["mobile"], "summary": "Analytics summary for mobile"},
        },
        "/mobile/inbox": {
            "get": {"tags": ["mobile"], "summary": "Paginated inbox for mobile"},
        },
        "/mobile/config": {
            "get": {"tags": ["mobile"], "summary": "App configuration & feature flags"},
        },
        # Search
        "/search": {
            "get": {"tags": ["search"], "summary": "Full-text search across all content"},
        },
        "/search/saved": {
            "get": {"tags": ["search"], "summary": "List saved searches"},
            "post": {"tags": ["search"], "summary": "Save a search"},
        },
        "/search/filters": {
            "get": {"tags": ["search"], "summary": "Get available filter options"},
        },
        "/search/suggest": {
            "get": {"tags": ["search"], "summary": "Real-time search suggestions"},
        },
    },
}

SWAGGER_UI = """<!DOCTYPE html>
<html>
<head>
  <title>SocialCMS API Documentation</title>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
</head>
<body>
<div id="swagger-ui"></div>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"> </script>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"> </script>
<script>
window.onload = function() {
  const ui = SwaggerUIBundle({
    url: "/api/openapi.json",
    dom_id: '#swagger-ui',
    presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
    layout: "StandaloneLayout",
    deepLinking: true,
    persistAuthorization: true,
  })
  window.ui = ui
}
</script>
</body>
</html>"""


@api_docs_bp.route("/openapi.json", methods=["GET"])
def openapi_spec():
    return jsonify(OPENAPI_SPEC)


@api_docs_bp.route("/docs", methods=["GET"])
def swagger_ui():
    return render_template_string(SWAGGER_UI)
