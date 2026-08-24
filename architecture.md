# חלק ב' – ארכיטקטורת Microservices

## חלוקה לשירותים

```
┌─────────────────────────────────────────────────────────────────┐
│                        API Gateway / BFF                        │
│              (rate limiting, auth, routing)                     │
└────────┬──────────┬──────────┬──────────┬──────────────────────┘
         │          │          │          │
    ┌────▼───┐ ┌────▼────┐ ┌───▼──────┐ ┌▼──────────┐ ┌──────────────┐
    │Customers│ │Requests │ │Documents │ │Reporting  │ │Notifications │
    │Service  │ │Service  │ │Service   │ │Service    │ │Service       │
    │         │ │         │ │          │ │(read-only)│ │              │
    └────┬────┘ └────┬────┘ └───┬──────┘ └─────┬─────┘ └──────┬───────┘
         │          │          │               │              │
    ┌────▼────┐ ┌────▼────┐ ┌───▼──────┐       │         ┌────▼──────┐
    │SQL      │ │SQL      │ │SQL       │       │         │SQL        │
    │Server   │ │Server   │ │Server    │       │         │Server     │
    └─────────┘ └─────────┘ └──────────┘       │         └───────────┘
                                         ┌──────▼──────┐
                                         │ Read Store  │
                                         │ (projections│
                                         │  / CQRS)    │
                                         └─────────────┘
```

## אחריות כל שירות

| שירות         | אחראי על                                       | events שמפרסם                              |
|---------------|------------------------------------------------|--------------------------------------------|
| Customers     | פרופיל לקוחות, חשבונות                         | `CustomerCreated`, `CustomerUpdated`        |
| Requests      | מחזור חיי בקשה, מעברי סטטוס                    | `RequestCreated`, `RequestStatusChanged`    |
| Documents     | קבצים מצורפים לבקשות                           | `DocumentUploaded`                          |
| Notifications | שליחת מייל/SMS/push למשתמשים                   | `NotificationSent`, `NotificationFailed`    |
| Reporting     | projections לדוחות ודשבורדים (קריאה בלבד)      | (לא מפרסם — מאזין לכולם)                   |

---

## תקשורת אמינה: Requests → Notifications

התרחיש: כשבקשה נוצרת או משנה סטטוס, יש לשלוח התראה למשתמש הרלוונטי.
מערכת ה-Notifications עלולה להיות זמנית לא זמינה.

### גישה: Outbox Pattern + RabbitMQ

```
Requests Service                    RabbitMQ                Notifications Service
     │                                  │                            │
     │  1. טרנזקציה אחת ב-SQL Server:   │                            │
     │     - UPDATE requests            │                            │
     │     - INSERT outbox_events       │                            │
     │       (אותה טרנזקציה!)           │                            │
     │                                  │                            │
     │  2. Outbox Relay (background):   │                            │
     │     סורק outbox_events           │                            │
     │     → מפרסם ל-RabbitMQ ─────────►│                            │
     │     → מסמן event כנשלח           │                            │
     │                                  │  3. RabbitMQ מעביר ────────►│
     │                                  │     (at-least-once)        │
     │                                  │                            │  4. בדיקת idempotency:
     │                                  │                            │     האם notif_id כבר נשלח?
     │                                  │                            │     כן → skip
     │                                  │                            │     לא → שלח + רשום
```

### למה Outbox Pattern?

**הבעיה:** אם נפרסם event ישירות אחרי שמירת הבקשה, ואז השרת קרס — ה-event אבד לנצח.

**הפתרון:**
1. כותבים את ה-event לטבלת `outbox_events` **באותה טרנזקציה** של שמירת הבקשה. אם הטרנזקציה נכשלת — גם ה-event מתבטל.
2. Relay process ברקע מוציא events מה-outbox ומפרסם ל-RabbitMQ.
3. Notifications Service **אידמפוטנטי** — שומר כל `notification_id` שעיבד ומדלג על כפילויות.

**תוצאה:** ה-Notifications Service יכול להיות לא זמין שעות — ה-events מצטברים ב-RabbitMQ ומעובדים כשהשירות חוזר.

### למה RabbitMQ ולא Azure Service Bus?

RabbitMQ הוא ה-message broker הקיים בארגון — שימוש בו עקבי עם הטכנולוגיות הקיימות ומונע תלות בשירות ענן ספציפי.

---

## סיכום דפוסי תקשורת

| דפוס               | מתי להשתמש                                          |
|--------------------|-----------------------------------------------------|
| REST (סינכרוני)    | שאילתות מול המשתמש שדורשות תגובה מיידית            |
| RabbitMQ (אסינכרוני)| domain events (שינויי סטטוס, יצירת בקשות)         |
| Outbox Pattern     | כל event שאסור שיאבד                               |
| Read Model / CQRS  | שאילתות Reporting שחוצות מספר תחומים               |
