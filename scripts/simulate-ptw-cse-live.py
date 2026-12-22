#!/usr/bin/env python3
"""
Live End-to-End Simulation: Permit to Work (Permis de Travail) + CSE / HSE Approval
Runs directly against the deployed Tamam API on this VPS and persists all data
in the real Dokploy PostgreSQL database (NO PURGE).
"""

import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
import uuid


def read_container_env(container_filter: str = "tamamworklfow-app") -> dict[str, str]:
    cid = subprocess.check_output(
        ["docker", "ps", "-q", "--filter", f"name={container_filter}"],
        text=True,
    ).strip().splitlines()[0]
    raw = subprocess.check_output(
        ["docker", "inspect", "--format", "{{range .Config.Env}}{{println .}}{{end}}", cid],
        text=True,
    )
    env = {}
    for line in raw.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            env[k] = v
    return env


class TamamClient:
    def __init__(self, base_url: str, token: str | None = None):
        self.base_url = base_url.rstrip("/")
        self.token = token

    def request(self, method: str, path: str, body=None, headers: dict[str, str] | None = None):
        url = f"{self.base_url}{path}"
        req_headers = {"Accept": "application/json"}
        if self.token:
            req_headers["Authorization"] = f"Bearer {self.token}"
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            req_headers["Content-Type"] = "application/json"
        if headers:
            req_headers.update(headers)
        req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read().decode("utf-8")
                return resp.status, (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as e:
            raw = e.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(raw) if raw else None
            except Exception:
                parsed = raw
            return e.code, parsed

    def login(self, email: str, password: str) -> str:
        status, body = self.request("POST", "/api/auth/login", {"email": email, "password": password})
        if status != 200 or not body or not body.get("token"):
            raise RuntimeError(f"Login failed for {email}: HTTP {status} -> {body}")
        self.token = body["token"]
        return self.token


def build_ptw_graph(wf_key: str, cse_email: str, ops_email: str) -> str:
    graph = {
        "id": wf_key,
        "name": "Permis de Travail (PTW) — Validation CSE & Exploitation",
        "version": "1.0",
        "nodes": [
            {
                "id": "trig-ptw-start",
                "type": "trigger",
                "position": {"x": 0, "y": 120},
                "data": {"nodeType": "trigger", "label": "Demande Permis de Travail"},
            },
            {
                "id": "dec-high-risk",
                "type": "decision",
                "position": {"x": 240, "y": 120},
                "data": {
                    "nodeType": "decision",
                    "label": "Risque Élevé (CSE requis) ?",
                    "decisionData": {
                        "logicOperator": "AND",
                        "conditions": [
                            {"field": "RiskLevel", "operator": "equals", "value": "High"}
                        ],
                    },
                },
            },
            {
                "id": "appr-cse-hse",
                "type": "approval",
                "position": {"x": 500, "y": 20},
                "data": {
                    "nodeType": "approval",
                    "label": "Validation CSE / HSE (Sécurité Industrielle)",
                    "approvalData": {
                        "assignmentType": "user",
                        "assignee": cse_email,
                        "outcomes": [
                            {"id": "approve", "label": "Approuver (Conforme CSE)", "color": "#059669"},
                            {"id": "reject", "label": "Refuser (Non conforme)", "color": "#DC2626"},
                        ],
                        "dueDateDays": 1,
                        "formId": None,
                        "formMode": "readonly",
                    },
                },
            },
            {
                "id": "appr-site-ops",
                "type": "approval",
                "position": {"x": 780, "y": 120},
                "data": {
                    "nodeType": "approval",
                    "label": "Autorisation Directeur d'Exploitation",
                    "approvalData": {
                        "assignmentType": "user",
                        "assignee": ops_email,
                        "outcomes": [
                            {"id": "approve", "label": "Délivrer le Permis", "color": "#059669"},
                            {"id": "reject", "label": "Refuser l'Intervention", "color": "#DC2626"},
                        ],
                        "dueDateDays": 1,
                        "formId": None,
                        "formMode": "readonly",
                    },
                },
            },
            {
                "id": "end-issued",
                "type": "end",
                "position": {"x": 1060, "y": 60},
                "data": {
                    "nodeType": "end",
                    "label": "Permis de Travail Délivré",
                    "endData": {"status": "completed", "message": "Permis de travail autorisé et archivé."},
                },
            },
            {
                "id": "end-rejected",
                "type": "end",
                "position": {"x": 1060, "y": 220},
                "data": {
                    "nodeType": "end",
                    "label": "Permis Refusé (Sécurité / Exploitation)",
                    "endData": {"status": "completed", "message": "Demande de permis refusée pour motif sécurité/exploitation."},
                },
            },
        ],
        "edges": [
            {"id": "e1", "source": "trig-ptw-start", "target": "dec-high-risk"},
            {"id": "e2", "source": "dec-high-risk", "target": "appr-cse-hse", "sourceHandle": "true"},
            {"id": "e3", "source": "dec-high-risk", "target": "appr-site-ops", "sourceHandle": "false"},
            {"id": "e4", "source": "appr-cse-hse", "target": "appr-site-ops", "sourceHandle": "approve"},
            {"id": "e5", "source": "appr-cse-hse", "target": "end-rejected", "sourceHandle": "reject"},
            {"id": "e6", "source": "appr-site-ops", "target": "end-issued", "sourceHandle": "approve"},
            {"id": "e7", "source": "appr-site-ops", "target": "end-rejected", "sourceHandle": "reject"},
        ],
    }
    return json.dumps(graph)


def main():
    cenv = read_container_env()
    base_url = os.environ.get("TAMAM_BASE_URL", cenv.get("Cors__AllowedOrigins__0", "https://tamam.itkan.tech"))
    admin_email = os.environ.get("TAMAM_ADMIN_EMAIL", cenv.get("Seed__PrimaryAdmin__Email", "admin@itkan.tech"))
    admin_password = os.environ.get("TAMAM_ADMIN_PASSWORD", cenv.get("TAMAM_INITIAL_ADMIN_PASSWORD", ""))
    sim_user_password = os.environ.get("PTW_SIM_USER_PASSWORD", "TamamPtw#2026!")

    if not admin_password:
        raise RuntimeError("Admin password not found in container env or TAMAM_ADMIN_PASSWORD.")

    print(f"==> Connecting to live Tamam API: {base_url}")
    admin = TamamClient(base_url)
    admin.login(admin_email, admin_password)
    print(f"    Authenticated as principal admin ({admin_email})")

    # 1. Ensure real simulation users exist
    sim_users = [
        {"name": "Amine Boudjemaa", "email": "amine.boudjemaa@itkan.tech", "role": "End User", "group": "Maintenance"},
        {"name": "Salima Haddad", "email": "salima.haddad@itkan.tech", "role": "End User", "group": "CSE-HSE"},
        {"name": "Mourad Kaci", "email": "mourad.kaci@itkan.tech", "role": "End User", "group": "Operations"},
    ]
    status, existing_users = admin.request("GET", "/api/users")
    assert status == 200, f"GET /api/users failed: {status} {existing_users}"
    existing_emails = {u["email"].lower() for u in existing_users}

    for u in sim_users:
        if u["email"].lower() in existing_emails:
            print(f"    [User exists] {u['name']} <{u['email']}> ({u['group']})")
        else:
            st, res = admin.request(
                "POST",
                "/api/users",
                {
                    "name": u["name"],
                    "email": u["email"],
                    "role": u["role"],
                    "group": u["group"],
                    "status": "Active",
                    "password": sim_user_password,
                },
            )
            assert st == 201, f"Create user {u['email']} failed: {st} {res}"
            print(f"    [User created] {u['name']} <{u['email']}> ({u['group']})")

    requester_email = "amine.boudjemaa@itkan.tech"
    cse_email = "salima.haddad@itkan.tech"
    ops_email = "mourad.kaci@itkan.tech"

    # 2. Ensure Permit-to-Work SmartObject exists & is published
    so_id = "so-permit-to-work-cse"
    st, all_sos = admin.request("GET", "/api/smartobjects")
    assert st == 200
    if not any(s["id"] == so_id for s in all_sos):
        st, res = admin.request(
            "POST",
            "/api/smartobjects",
            {
                "id": so_id,
                "name": "PermitToWorkCse",
                "displayName": "Permis de Travail (PTW — CSE/HSE)",
                "description": "Registre officiel des permis de travail industriels et validations CSE/HSE",
                "category": "HSE & Sécurité",
                "fields": [
                    {"name": "PermitNumber", "displayName": "N° Permis", "type": "Text", "required": True, "isPrimaryKey": True},
                    {"name": "WorkType", "displayName": "Type d'intervention", "type": "Text", "required": True},
                    {"name": "SiteZone", "displayName": "Zone / Unité", "type": "Text", "required": True},
                    {"name": "Contractor", "displayName": "Entreprise / Équipe", "type": "Text", "required": True},
                    {"name": "RiskLevel", "displayName": "Niveau de Risque", "type": "Text", "required": True},
                    {"name": "GasTestStatus", "displayName": "Test Atmosphérique / Gaz", "type": "Text", "required": True},
                    {"name": "WorkDescription", "displayName": "Description des Travaux", "type": "Text", "required": True},
                ],
            },
        )
        assert st == 201, f"Create SmartObject failed: {st} {res}"
        st, _ = admin.request("POST", f"/api/smartobjects/{so_id}/publish")
        assert st == 200, f"Publish SmartObject failed: {st}"
        print(f"    [SmartObject created & published] {so_id}")
    else:
        print(f"    [SmartObject exists] {so_id}")

    # 3. Ensure Permit-to-Work Workflow Definition exists
    wf_key = "permit-to-work-cse"
    st, res = admin.request(
        "POST",
        "/api/definitions",
        {
            "workflowKey": wf_key,
            "name": "Permis de Travail (PTW) — Validation CSE & Exploitation",
            "description": "Circuit officiel d'autorisation de travaux à risque avec validation obligatoire CSE/HSE puis Directeur d'Exploitation.",
            "graphJson": build_ptw_graph(wf_key, cse_email, ops_email),
            "createdBy": admin_email,
            "category": "HSE & Sécurité",
        },
    )
    assert st in (200, 201), f"Create/update definition failed: {st} {res}"
    print(f"    [Workflow Definition ready] {wf_key}")

    # 4. Ensure Permit-to-Work SmartForm exists & is published
    form_id = "form-permit-to-work-cse"
    st, all_forms = admin.request("GET", "/api/smartforms")
    assert st == 200
    if not any(f["id"] == form_id for f in all_forms):
        st, res = admin.request(
            "POST",
            "/api/smartforms",
            {
                "id": form_id,
                "name": "PermitToWorkCseForm",
                "title": "Demande de Permis de Travail (PTW — CSE)",
                "description": "Formulaire de demande d'autorisation de travaux à risque soumis à validation CSE/HSE et Exploitation.",
                "category": "HSE & Sécurité",
                "linkedSmartObjectId": so_id,
                "linkedWorkflowKey": wf_key,
                "status": "Draft",
                "fields": [
                    {"id": "f-num", "name": "PermitNumber", "label": "N° Permis", "type": "text", "required": True},
                    {"id": "f-type", "name": "WorkType", "label": "Type d'intervention", "type": "text", "required": True},
                    {"id": "f-zone", "name": "SiteZone", "label": "Zone / Unité", "type": "text", "required": True},
                    {"id": "f-ctr", "name": "Contractor", "label": "Entreprise / Équipe", "type": "text", "required": True},
                    {"id": "f-risk", "name": "RiskLevel", "label": "Niveau de Risque (High/Standard)", "type": "text", "required": True},
                    {"id": "f-gas", "name": "GasTestStatus", "label": "Test Gaz / Atmosphère", "type": "text", "required": True},
                    {"id": "f-desc", "name": "WorkDescription", "label": "Description détaillée", "type": "textarea", "required": True},
                ],
            },
        )
        assert st == 201, f"Create SmartForm failed: {st} {res}"
        st, _ = admin.request("POST", f"/api/smartforms/{form_id}/publish")
        assert st == 200, f"Publish SmartForm failed: {st}"
        print(f"    [SmartForm created & published] {form_id}")
    else:
        print(f"    [SmartForm exists] {form_id}")

    # Log in as real business actors
    requester = TamamClient(base_url)
    requester.login(requester_email, sim_user_password)
    cse = TamamClient(base_url)
    cse.login(cse_email, sim_user_password)
    ops = TamamClient(base_url)
    ops.login(ops_email, sim_user_password)

    run_tag = uuid.uuid4().hex[:4].upper()

    def submit_ptw(payload: dict) -> tuple[str, str]:
        st, res = requester.request(
            "POST",
            f"/api/smartforms/{form_id}/submit",
            {"data": payload, "startLinkedWorkflow": True},
            headers={"Idempotency-Key": str(uuid.uuid4())},
        )
        assert st == 201, f"Submit PTW failed: {st} {res}"
        return res["id"], res["linkedInstanceId"]

    def get_pending_task(actor: TamamClient, instance_id: str) -> dict:
        st, tasks = actor.request("GET", f"/api/tasks/instance/{instance_id}")
        assert st == 200, f"GET tasks failed: {st} {tasks}"
        pending = [t for t in tasks if t["status"] == "Pending"]
        assert len(pending) == 1, f"Expected 1 pending task for {instance_id}, got: {tasks}"
        return pending[0]

    # Scenario 1: High-Risk Hot Work -> Approved by CSE -> Approved by Site Ops (Completed)
    s1_sub, s1_inst = submit_ptw({
        "PermitNumber": f"PTW-2026-HOT-{run_tag}",
        "WorkType": "Travaux à Chaud (Soudure TIG)",
        "SiteZone": "Unité 3 — Collecteur Vapeur HP (Skikda)",
        "Contractor": "SARL Maintenance Industrielle El-Badr",
        "RiskLevel": "High",
        "GasTestStatus": "LEL 0% / O2 20.9% / H2S 0 ppm (Validé)",
        "WorkDescription": "Remplacement bride DN150 et soudure sur ligne vapeur avec balisage zone et vigie feu.",
    })
    t1_cse = get_pending_task(cse, s1_inst)
    st, _ = cse.request("POST", f"/api/tasks/{t1_cse['taskId']}/complete", {
        "outcome": "approve",
        "comments": "Inspection CSE conforme : test gaz LEL 0%, 2 extincteurs CO2 sur place, permis feu signé.",
    })
    assert st == 200
    t1_ops = get_pending_task(ops, s1_inst)
    st, _ = ops.request("POST", f"/api/tasks/{t1_ops['taskId']}/complete", {
        "outcome": "approve",
        "comments": "Autorisation d'exploitation délivrée pour la fenêtre 08h00–17h00. Consignation vérifiée.",
    })
    assert st == 200
    print(f"==> [Scenario 1 APPROVED] PTW-2026-HOT-{run_tag} | Instance={s1_inst} | Submission={s1_sub}")

    # Scenario 2: High-Risk Confined Space -> Rejected by CSE (Non-compliant)
    s2_sub, s2_inst = submit_ptw({
        "PermitNumber": f"PTW-2026-CONF-{run_tag}",
        "WorkType": "Espace Confiné (Inspection Interne)",
        "SiteZone": "Cuve de Stockage B2 — Zone Nord",
        "Contractor": "Équipe Maintenance Interne",
        "RiskLevel": "High",
        "GasTestStatus": "Non effectué",
        "WorkDescription": "Entrée en cuve pour nettoyage et contrôle visuel des parois internes.",
    })
    t2_cse = get_pending_task(cse, s2_inst)
    st, _ = cse.request("POST", f"/api/tasks/{t2_cse['taskId']}/complete", {
        "outcome": "reject",
        "comments": "Refus CSE : test atmosphérique O2/H2S absent et surveillant de trou d'homme non désigné.",
    })
    assert st == 200
    print(f"==> [Scenario 2 REJECTED BY CSE] PTW-2026-CONF-{run_tag} | Instance={s2_inst} | Submission={s2_sub}")

    # Scenario 3: High-Risk Electrical Isolation -> Left PENDING in CSE Inbox for live inspection
    s3_sub, s3_inst = submit_ptw({
        "PermitNumber": f"PTW-2026-ELEC-{run_tag}",
        "WorkType": "Consignation Électrique HT (30kV)",
        "SiteZone": "Poste Électrique Principal — Cellule T2",
        "Contractor": "EURL Electro-Energie Algérie",
        "RiskLevel": "High",
        "GasTestStatus": "Non applicable (Zone électrique)",
        "WorkDescription": "Consignation cellule 30kV et maintenance préventive disjoncteur SF6.",
    })
    t3_cse = get_pending_task(cse, s3_inst)
    print(f"==> [Scenario 3 PENDING CSE] PTW-2026-ELEC-{run_tag} | Instance={s3_inst} | PendingTask={t3_cse['taskId']} (Assignee={cse_email})")

    print("\nAll 3 live Permit-to-Work (CSE) scenarios persisted in Dokploy PostgreSQL (no data purged).")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
