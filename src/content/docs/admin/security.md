---
published: 2026-03-10
title: "Security & Access Control"
description: "Set up two-factor authentication in RepairOps, manage API keys and staff permissions, and use audit logs to review account activity."
sidebar:
  order: 6
---

Secure your RepairOps organization with multi-factor authentication, API key management, role-based access control, and audit logging.

## Two-Factor Authentication (2FA)

### Enabling 2FA for Your Account

Protect your account from unauthorized access:

1. **Settings** → **Security** → **Two-Factor Authentication**
2. Click **Enable 2FA**
3. Select preferred method:
   - **Authenticator App** (recommended) — Use Google Authenticator, Authy, etc.
   - **SMS/Text Message** — Code sent via SMS
   - **Backup Codes** — One-time codes (save in secure location)
4. Complete setup (scan QR code, confirm code)
5. Save backup codes in a secure location

<img src="/images/screenshots/light/desktop/two-factor-setup.png" alt="RepairOps Two-Factor Authentication setup with QR code and backup codes" class="screenshot light-only" loading="lazy" />
<img src="/images/screenshots/dark/desktop/two-factor-setup.png" alt="RepairOps Two-Factor Authentication setup with QR code and backup codes" class="screenshot dark-only" loading="lazy" />

### Requiring 2FA for All Team Members

For Enterprise tier:

1. **Settings** → **Security** → **2FA Enforcement**
2. Select enforcement level:
   - **Optional** — Users can enable 2FA (default)
   - **For Admins** — Required for Owner/Manager roles only
   - **Required** — All users must enable 2FA
3. Save

Users are notified and have 7 days to enable 2FA before access is restricted.

### Recovery Codes

If you lose access to your authenticator app:

1. **Settings** → **Security** → **Backup Codes**
2. Each code can be used once
3. After using a code, generate new backup codes
4. Save in secure location (password manager, printed/locked)

## API Key Management

API keys allow external applications to access RepairOps data and workflows.

### Creating an API Key

1. Navigate to **Settings** → **API Keys**
2. Click **Generate New Key**
3. Name your key (e.g., "Inventory Sync")
4. Select scope (permissions) — scopes are hierarchical (`write` includes `read`; `admin` includes both):
   - **read** — view data (tickets, customers, devices, inventory, reports)
   - **write** — read, plus create/update tickets, customers, and devices
   - **admin** — write, plus webhook management and plugin submission
5. Set expiration (optional)
6. Click **Create**
7. **Copy the key immediately** — it starts with `ro_live_` and is shown only once

The REST API requires the **Business** or **Enterprise** tier, and only an organization **OWNER**
can create or revoke keys.

<img src="/images/screenshots/light/desktop/settings-notifications.png" alt="RepairOps Notification settings for security alerts" class="screenshot light-only" loading="lazy" />
<img src="/images/screenshots/dark/desktop/settings-notifications.png" alt="RepairOps Notification settings for security alerts" class="screenshot dark-only" loading="lazy" />

### Using API Keys

Replace `https://repair.example.com` with the address of your RepairOps instance and include your key in the Authorization header.

```bash
curl -H "Authorization: Bearer ro_live_YOUR_API_KEY" \
  https://repair.example.com/api/v1/tickets
```

See [API Reference](/developer/api-reference/) for full API documentation.

### API Key Security

- Never commit keys to version control (use environment variables)
- Don't share keys in emails or chat
- Rotate keys every 90 days
- Delete keys you no longer use
- Use separate keys for different applications

### Rate Limits

API calls are rate-limited **per key** on a sliding 60-second window:

| Plan | Default limit |
|------|---------------|
| Business | 100 requests / minute |
| Enterprise | 1,000 requests / minute |

Requests exceeding the limit return `429 Too Many Requests` with a `Retry-After: 60` header. Each
request also counts against your monthly `api_calls` meter (Business 50,000 / Enterprise 500,000);
exhausting it returns `402`.

## Role-Based Access Control (RBAC)

RepairOps has 7 roles with different permissions:

### Owner
- Full access to all features and settings
- Manage billing and subscriptions
- Add/remove team members
- Access company-wide reports
- Delete organization data

### Manager
- Manage all repair tickets and workflow
- View and assign work
- Access all reports and analytics
- Approve estimates
- Cannot change billing or user roles

### Front Desk
- Create tickets (check-in)
- View and approve customer estimates
- Process payments and pickups
- Cannot assign work or view detailed pricing

### Technician
- View assigned tickets
- Log repair work and parts usage
- Update ticket status
- Cannot see other technicians' work or financial data

### QC (Quality Control)
- Access QC queue
- Review completed repairs
- Pass/fail decisions
- Cannot modify active repairs

### Accounting
- View invoices, payment records, and financial reporting
- Read-only for ticket operations — cannot create, edit, or transition tickets

### Dispatcher
- View the ticket queue and assign technicians
- Cannot perform repairs, process payments, or transition tickets

### Assigning Roles

1. **Settings** → **Team** → **Members**
2. Click a team member
3. Change role from dropdown
4. Save

Only Owners can change roles.

## Multi-Tenant Isolation (RLS)

RepairOps uses **Row-Level Security (RLS)** to ensure data isolation:

**How it works:**
- Every ticket, customer, and file has an `org_id` (organization ID)
- Database enforces that users can only access data from their organization
- Even if a user's API key is compromised, they cannot access other orgs' data

**You don't configure this** — it's built-in and automatic.

## Audit Logging

Track all security events and data changes:

### Viewing Audit Logs

1. **Settings** → **Security** → **Audit Log**
2. View events:
   - Login/logout
   - User added/removed
   - Data changed (tickets, customers, etc.)
   - API access
   - Settings changed
   - Failed access attempts
3. Filter by:
   - Date range
   - Event type
   - User
   - Resource (ticket, customer, etc.)

### Audit Log Details

Each log entry includes:
- **Timestamp** — When the action occurred
- **User** — Who performed the action
- **Action** — What was done (login, create, update, delete)
- **Resource** — What was affected (ticket #123, customer #456)
- **IP Address** — Where the request came from
- **Result** — Success/failure

### Retention

Audit logs are retained:
- **Starter:** 90 days
- **Pro:** 1 year
- **Enterprise:** 2 years

Older logs are deleted automatically.

## Secrets Encryption

Sensitive data like API keys and payment details are encrypted:

### Encryption Details

- **Method:** AES-256-GCM envelope encryption
- **Key management:** platform-managed data keys with key-ring rotation support
- **Access:** secrets are decrypted server-side only; reveals are gated and written to the audit trail

### What's Encrypted

- API keys (vendor integrations)
- Payment-provider tokens (card data itself is held by the payment processor, not RepairOps)
- SAML/OIDC credentials
- 3rd-party API credentials
- SSH keys (for self-hosted backups)

### Accessing Encrypted Secrets

When you need to reveal a secret:

1. **Settings** → **Integrations** → Click the integration
2. Click **Reveal Secret**
3. You must confirm with 2FA
4. Secret is decrypted and displayed (once only)
5. Action is logged to audit trail

**Why confirm with 2FA?** This prevents attackers with access to your session from stealing secrets.

## Password Security

RepairOps enforces strong password policies:

### Starter & Pro
- Minimum 12 characters
- Mix of uppercase, lowercase, numbers, symbols
- Cannot reuse last 5 passwords

### Enterprise (Configurable)
- Minimum length (default: 12)
- Complexity requirements (enable/disable)
- Expiration (e.g., change every 90 days)
- Password history (number of previous passwords to check)

Set policy in **Settings** → **Security** → **Password Policy** (Enterprise only).

## Session Management

### Session Timeout

Configure how long users can remain logged in idle:

1. **Settings** → **Security** → **Session Management**
2. Set idle timeout (default: 30 minutes)
3. After inactivity, users are logged out

### Concurrent Session Limit

Limit how many active sessions one user can have:

1. **Settings** → **Security** → **Session Limits**
2. Default: 5 concurrent sessions per user
3. If exceeded, oldest session is logged out

This prevents session hijacking or shared accounts.

### Remember Device

Users can check "Remember this device" during login:
- Device is trusted for 30 days
- User doesn't need 2FA on subsequent logins from that device
- Can be cleared manually in **Settings** → **Trusted Devices**

## Network Security

### IP Whitelisting (Enterprise)

Restrict RepairOps access to specific IP addresses:

1. **Settings** → **Security** → **IP Whitelist**
2. Add IP addresses or ranges (CIDR notation)
3. Only requests from whitelisted IPs are accepted
4. All other requests are blocked with 403 Forbidden

Example:
```
192.168.1.0/24     (all IPs in your office)
203.0.113.42       (specific vendor IP)
```

### VPN / Private Networks

For Enterprise, RepairOps can be deployed on a private network:
- Not accessible from the internet
- Access only through your VPN
- Contact support for setup

## Data Privacy

### GDPR Compliance

RepairOps is GDPR-compliant:
- Data processing agreement (DPA) available
- Right to be forgotten (data export/deletion)
- Lawful basis (contract, consent, legitimate interest)
- Data residency options (EU, US, or your choice)

Request DPA at [legal@repairops.app](mailto:legal@repairops.app).

### CCPA Compliance

California residents' rights are supported:
- Right to know (export all data)
- Right to delete (removal of all records)
- Right to opt-out (no sale of personal info)

Process requests in **Settings** → **Compliance** → **Data Requests**.

### HIPAA (Health Information)

If storing patient health records:
- Business Associate Agreement (BAA) required
- Available for Enterprise tier only
- Contact support for BAA

## Security Best Practices

**Checklist:**
- [ ] Enable 2FA for all admin accounts
- [ ] Rotate API keys every 90 days
- [ ] Review audit logs monthly
- [ ] Remove unused user accounts
- [ ] Set appropriate role/permission levels
- [ ] Use strong, unique passwords
- [ ] Keep RepairOps updated
- [ ] Test disaster recovery (backups) quarterly
- [ ] Review data access patterns

**For Admins:**
- Do not share admin passwords
- Do not use admin account for daily work (use regular user account)
- Monitor failed login attempts in audit log
- Disable 2FA fallback methods (SMS) if possible; use authenticator app only

**For Users:**
- Change password every 90 days
- Never reuse passwords across sites
- Use a password manager
- Report suspicious activity immediately
- Lock computer when stepping away

## Incident Response

### If You Suspect a Security Issue

1. **Immediately log out** of RepairOps from all devices
2. **Change your password**
3. **Enable 2FA** if not already enabled
4. **Contact support:** [security@repairops.app](mailto:security@repairops.app)
5. We'll investigate and advise next steps

### If You Notice Unauthorized Access

1. **Change admin password immediately**
2. **Review audit logs** for suspicious activity
3. **Disable any suspicious API keys**
4. **Force logout all users:** **Settings** → **Security** → **Logout All Sessions**
5. **Contact support** for incident investigation

## Compliance Certifications

RepairOps maintains the following:
- **SOC 2 Type II** — Security, availability, integrity audits
- **ISO 27001** — Information security management
- **PCI-DSS 3.2** — Payment card security

Audit reports available under NDA upon request.

## Related Documentation

- **[Billing](/admin/billing/)** — Payment security
- **[Backups](/admin/backups/)** — Data backup encryption
- **[SSO](/admin/sso/)** — Authentication integration
- **[API Reference](/developer/api-reference/)** — API key usage
