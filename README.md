# פתרון מבחן מועמד – חיפוש וסינון בקשות

## הרצת הפרויקט

### Backend

```bash
cd src/Requests.Api
dotnet run
```

ה-API עולה על:
- HTTP:  `http://localhost:60702`
- HTTPS: `https://localhost:60701`
- Swagger UI: `http://localhost:60702/swagger`

בהרצה מ-Visual Studio (IIS Express):
- HTTP:  `http://localhost:53657`
- HTTPS: `https://localhost:44300`
- Swagger UI: `https://localhost:44300/swagger`

> **הערה:** קובץ `nuget.config` בשורש הפרויקט מגדיר שימוש ב-NuGet הציבורי בלבד.

### Frontend

```bash
cd frontend
npm install
ng serve
# פתחו http://localhost:4200
```

ודאו שה-Backend רץ לפני הפעלת ה-Frontend.

> **הגדרת כתובת ה-API:** בקובץ `frontend/src/environments/environment.ts` ניתן לשנות את `apiUrl` בהתאם לפורט שעל ה-backend רץ עליו.

---

## טכנולוגיות שנבחרו

| שכבה       | טכנולוגיה                         | סיבה                                                                  |
|------------|-----------------------------------|-----------------------------------------------------------------------|
| Backend    | .NET 8, ASP.NET Core Web API      | הפרויקט הקיים — לא היה צורך להחליף                                   |
| ORM        | Entity Framework Core (InMemory)  | קיים בפרויקט; InMemory מתאים לתרגיל מועמד                            |
| Frontend   | Angular 21 (standalone)           | גרסה עדכנית עם standalone components ו-zone.js לתאימות מלאה עם Angular Material |
| UI library | Angular Material 21               | נגישות מובנית, table/paginator/datepicker מוכנים לשימוש              |
| ניהול state | Component state + Angular Router | ללא NgRx — URL-based state פשוט יותר וניתן לבדיקה                    |

---

## הנחות

1. **אימות מדומה דרך headers** — `X-User-Id` ו-`X-Is-Admin` כפי שהוגדר בפרויקט המקורי. ה-UI חושף toggle לעבור בין משתמש רגיל ל-admin ללא צורך ב-Postman.
2. **InMemory database** — הנתונים מתאפסים בכל הפעלה מחדש של השרת. מעבר ל-SQL Server ידרוש EF Core migrations.
3. **500 רשומות seed** — ה-seeder יוצר OwnerId בטווח 1–5. לבדיקת הרשאות: הגדירו User ID=1 עם Admin כבוי — תראו ~186 רשומות; עם Admin פעיל — 500 רשומות.
4. **ערכי enum כמספרים** — `status=1` = New, `status=2` = InProgress וכו'. ה-Frontend ממיר למחרוזות קריאות.
5. **סינון תאריכים כולל** — `createdTo` כולל את כל היום (עד 23:59:59).

---

## החלטות טכניות

### החלטה 1: אכיפת הרשאות ברמת ה-Query ולא בזיכרון

**שנבחר:** הוספת תנאי `WHERE OwnerId = @userId OR AssignedToUserId = @userId` ל-`IQueryable` לפני שליפת נתונים מה-DB.

**חלופה שנשקלה:** המשך הגישה הקיימת — טעינת כל הרשומות לזיכרון וסינון בשכבת ה-Service.

**למה שיניתי:** עם מיליוני רשומות, הגישה הקיימת טוענת את כל הטבלה לזיכרון בכל בקשה. סינון ברמת ה-DB רץ עם index ומחזיר רק את הנתונים הרלוונטיים.

**פשרה שצוינה:** ה-Repository מקבל `userId` ו-`isAdmin` כפרמטרים, מה שמגביר את ה-coupling מעט. חלופה היא Query Specification object, אך לצורך תרגיל זה הפרמטרים הישירים קריאים יותר.

### החלטה 2: Endpoint חדש `/search` במקום שינוי ה-`/`

**שנבחר:** `GET /api/requests/search` — endpoint חדש לצד הקיים.

**חלופה:** הוספת query params ל-endpoint הקיים.

**למה:** שני ה-endpoints מחזירים מבנה שונה — `IReadOnlyList<RequestDto>` לעומת `PagedResult<RequestDto>`. שינוי ה-endpoint הקיים היה שובר תאימות לאחור.

### החלטה 3: `IQueryable` composition במקום Stored Procedures

**שנבחר:** כל פילטר מוסיף `.Where()` ל-query בצורה קומפוזיטיבית.

**למה:** Type-safe, ניתן לבדיקה, וקל להוסיף פילטרים חדשים. EF Core מתרגם את כל ה-query ל-SQL פרמטרי אחד.

---

## מה לא הספקתי

- **אימות אמיתי** (JWT/OpenID Connect) — headers מספיקים לתרגיל אך לא לפרודקשן.
- **EF Core migrations** — InMemory לא דורש זאת. מעבר ל-SQL Server ידרוש `dotnet ef migrations add Initial`.
- **בדיקות יחידה נוספות** לחיפוש — הבדיקות הקיימות בודקות הרשאות על `GetRequestsAsync`. הייתי מוסיף בדיקות ל-`SearchAsync`: (א) כל סוג פילטר, (ב) גבולות pagination, (ג) קלט לא חוקי.
- **הגדרת index ב-SQL Server** — בפרודקשן הייתי מוסיף index מורכב על `(OwnerId, AssignedToUserId, Status, CreatedAt)`.
- **CORS לפרודקשן** — כרגע `AllowAnyOrigin`. בפרודקשן יש להגביל ל-origin הספציפי של ה-Frontend.
