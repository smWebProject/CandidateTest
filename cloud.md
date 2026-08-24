# חלק ג' – פריסה ב-Cloud (Azure)

## תרשים ארכיטקטורה

```
                         ┌──────────────────────────────────────────────────────┐
                         │                        Azure                         │
                         │                                                      │
  משתמשים ──► Azure      │  ┌────────────────────────────────────────────────┐  │
  Front Door (CDN + WAF) │  │           AKS Cluster (Kubernetes)             │  │
       │                 │  │                                                │  │
       │                 │  │  ┌─────────────┐     ┌──────────────────┐     │  │
       ▼                 │  │  │  Requests   │     │  Notifications   │     │  │
  Angular SPA ───────────┼──┼─►│  Service    │     │  Service         │     │  │
  (Static Web App)       │  │  │ (.NET Core 8│     │  (.NET Core 8)   │     │  │
                         │  │  │  2–10 pods) │     │  (1–5 pods)      │     │  │
                         │  │  └──────┬──────┘     └────────┬─────────┘     │  │
                         │  │         │                     │               │  │
                         │  │  ┌──────▼──────┐   ┌──────────▼──────────┐   │  │
                         │  │  │  Customers  │   │  Documents Service  │   │  │
                         │  │  │  Service    │   │  (.NET Core 8)      │   │  │
                         │  │  └─────────────┘   └────────────────────-┘   │  │
                         │  │                                                │  │
                         │  └────────────────────────────────────────────────┘  │
                         │              │                      │                 │
                         │  ┌───────────▼───────┐  ┌──────────▼──────────┐      │
                         │  │  SQL Server       │  │  RabbitMQ           │      │
                         │  │  (Azure SQL /     │  │  (Azure VM או       │      │
                         │  │  per-service DB)  │  │   Container)        │      │
                         │  │  + Read Replica   │  └─────────────────────┘      │
                         │  └───────────────────┘                               │
                         │                                                      │
                         │  ┌───────────────────┐  ┌──────────────────────┐    │
                         │  │  Azure Blob       │  │  Azure Monitor +     │    │
                         │  │  Storage          │  │  Application Insights│    │
                         │  │  (Documents)      │  └──────────────────────┘    │
                         │  └───────────────────┘                               │
                         └──────────────────────────────────────────────────────┘
```

## נימוק לכל רכיב

| רכיב                     | בחירה                        | סיבה                                                                              |
|--------------------------|------------------------------|-----------------------------------------------------------------------------------|
| **Compute**              | AKS (Kubernetes)             | מריץ את כל ה-microservices כ-containers; scaling אוטומטי לכל שירות בנפרד         |
| **Frontend**             | Azure Static Web Apps        | Angular הוא קבצים סטטיים — לא צריך שרת; CDN מובנה + SSL אוטומטי                 |
| **Edge / WAF**           | Azure Front Door             | הגנת DDoS, WAF, load balancing גלובלי לפני שהתעבורה מגיעה ל-AKS                |
| **Database**             | SQL Server (Azure SQL)       | הטכנולוגיה הקיימת בארגון; DB נפרד לכל שירות; Read Replica לשאילתות Reporting    |
| **Messaging**            | RabbitMQ                     | הטכנולוגיה הקיימת בארגון — עקביות עם הסביבה הקיימת                               |
| **Blob Storage**         | Azure Blob Storage           | אחסון קבצים ומסמכים בעלות נמוכה; lifecycle policies לארכיב                       |
| **Monitoring**           | Azure Monitor + App Insights | distributed tracing בין שירותים, מטריקות live, התראות                           |
| **Secrets**              | Azure Key Vault              | connection strings ו-API keys — לא בקוד, נמשכים בזמן ריצה                       |
| **CI/CD**                | Azure DevOps (TFS)           | הכלי הקיים בארגון — pipelines לבניה, בדיקות ו-deploy ל-AKS                      |
| **Container Registry**   | Azure Container Registry     | registry פרטי ל-Docker images; geo-replication לפולים מהירים                    |

## אסטרטגיית Scaling

- **Requests Service** — stateless, מסתקל ל-10+ pods בשעות עומס
- **Notifications Service** — מסתקל לפי **גודל התור ב-RabbitMQ** — ככל שיש יותר הודעות ממתינות, עולים pods נוספים
- **Reporting Service** — קורא מ-Read Replica בלבד, מסתקל בנפרד ללא השפעה על ה-DB הראשי
- **RabbitMQ** — רץ כ-cluster עם 3 nodes לגבוהה זמינות

## מה הייתי מוסיף בפרודקשן

- **Managed Identity** — כל שירות מתחבר ל-SQL ול-RabbitMQ ללא passwords, דרך זהות מנוהלת של Azure
- **Geo-redundancy** — failover אקטיבי-פסיבי ל-region שני עבור ה-SQL databases
- **Helm Charts** — לניהול ה-Kubernetes deployments בצורה מסודרת
- **Pipeline ב-Azure DevOps (TFS)** — build → test → Docker image → push to ACR → deploy to AKS
