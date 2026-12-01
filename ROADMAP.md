# Vortex — Roadmap

> Краткая операционная сводка. Полные требования — в [PROJECT_SPEC.md](docs/PROJECT_SPEC.md), матрица проверки — в [RELEASE_CANDIDATE_CHECKLIST.md](docs/RELEASE_CANDIDATE_CHECKLIST.md), история — в [PROJECT_HISTORY.md](docs/PROJECT_HISTORY.md).

**Версия:** 1.0  
**Дата статуса:** 01.12.2026  
**Релиз:** Release Candidate ещё не принят — решение NO-GO до ручной приёмки.

## Принципы
- Не расширять scope Vortex 1.0 новыми функциями.
- Firebase Spark — обязательное ограничение; не переходить на платный тариф.
- Не менять Production Rules, данные или инфраструктуру автоматически.
- CI/Emulator PASS не заменяет ручную двухаккаунтную приёмку.
- Не заявлять E2EE, MFA, серверные push или звонки: они не входят в 1.0.

## Этапы

| Этап | Статус | Критерий закрытия |
|---|---|---|
| Scope freeze | **DONE** | Scope 1.0 зафиксирован в PROJECT_SPEC |
| Регистрация и безопасность | Автотесты PASS; ручная проверка открыта | Два независимых аккаунта, legacy account и Production Rules review |
| Личная переписка | Автотесты PASS; базовая двухаккаунтная smoke-проверка RC-P01–P06 подтверждена владельцем | Offline/reconnect, multi-tab, account switching и оставшиеся RC/staging gates |
| Offline Queue | **DONE** | 100 раундов / 200 сообщений; Playwright offline→online, duplicate retry, owner isolation, multi-tab, tab/browser restart, no-Web-Locks fallback. Browser sink is simulated; live Firebase delivery remains a manual/staging gate. |
| Группы и каналы | Emulator coverage PASS; ручная проверка открыта | Роли, членство, публикации и выход на двух аккаунтах |
| UI и доступность | Dialog focus regression PASS; ручная проверка открыта | Телефон, desktop, клавиатура и screen reader |
| Release Candidate | Не начат | Все P0 и включённые P1 критерии приняты |
| Выпуск 1.0 | Не начат | Явное принятие владельца, публикация и post-deploy smoke |

## Последние подтверждённые изменения
- **Offline Queue test boundary clarified:** Chromium browser smoke uses real offline emulation and the production OfflineService, but its `executeAction` is a localStorage fake remote sink, not Firebase. AUTO-23 is automated client-queue PASS only; actual Firebase RC-P07 remains NOT TESTED until a Firebase-backed manual/staging run is recorded.
- **Post-merge verification after PR #174:** Quality CI [#46436168318](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46436168318) PASS and GitHub Pages build/deploy [#46436168275](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46436168275) PASS on main SHA `94498daca1cacb907f4fcde2646d987f68b0ffc7`. These automated results do not close manual RC-P07–P14 or staging/security RC-S01–S09.
- **PR #172:** исправлен focus trap: элементы с любым отрицательным `tabIndex` исключаются из последовательной навигации; unit regression PASS; Quality CI [#46432696778](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46432696778) PASS; объединён в main.
- **PR #173:** ReactionPicker возвращает фокус вызывающему элементу при закрытии/размонтировании; добавлен browser smoke через Vite fixture; Quality CI [#46433800994](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46433800994) PASS; объединён в main (SHA `57708486`). Ручные RC-P11–P13 остаются NOT TESTED.
- **PR #164:** исправлена потеря сообщений между вкладками. Общий массив заменён независимыми durable records. PR объединён в main.
- **PR #147:** добавлен Firestore Emulator regression на конкурентный повтор отправки с одинаковым стабильным message ID; тест проверяет одну запись и согласованный preview. Текущий `tests/firebaseRules.test.js` также покрывает гонку разных message ID и выбор последнего committed preview. Это Emulator/CI evidence, не live Production acceptance.
- **CI #45181260085:** полный Quality workflow прошёл на PR head: 296 unit PASS, 57 intentional skips, 55 Rules PASS, 2 Auth PASS, browser/E2E/build PASS.
- **Browser stress:** 100 конкурентных раундов, 200/200 сообщений сохранены и доставлены; подтверждены no-Web-Locks fallback, tab reopen и полный browser-context restart.
- **Post-merge CI #45182788336:** PASS на merge commit.
- **CI #45182857956:** PASS после PR #164.
- **GitHub Pages #45182857974:** build и deploy PASS после PR #164.
- **CI #45195181299:** PASS на main SHA `bbbb9a3569416baf0c917c95f28a05ad595b4c9d`.
- **GitHub Pages #45195181874:** build и deploy PASS на том же SHA.
- **RC checklist:** создан [docs/RELEASE_CANDIDATE_CHECKLIST.md](docs/RELEASE_CANDIDATE_CHECKLIST.md); ручные и staging-gates пока NOT TESTED.
- **RC runbooks (24.11):** добавлены подробные инструкции для offline/reconnect/multi-tab/account switching (RC-P07–P10), responsive/keyboard/screen reader (RC-P11–P13) и staging-only legacy registration/profile recovery (RC-S03). Это документация процедуры, а не подтверждение прохождения тестов; все соответствующие статусы остаются NOT TESTED.
- **Security source review (24.11):** выполнен read-only просмотр firestore.rules, storage.rules, firebase.json и .env.example; ключевые ограничения доступа зафиксированы в [docs/FIREBASE_SECURITY_REVIEW.md](docs/FIREBASE_SECURITY_REVIEW.md). Production Rules, legacy-данные и Storage lifecycle не подтверждены; security gate остаётся NOT TESTED/BLOCKED до owner read-only comparison и отдельного staging.
- **Security regression coverage (24.11):** добавлены Emulator tests на owner-only private profile, public profile field allowlist и ownership/immutability username claim. Тесты ожидают CI; это не production/staging acceptance.
- **Group/channel revocation tests (24.11):** добавлены Emulator cases на немедленный отзыв доступа после исключения из группы/отписки от канала, запрет чтения старых сообщений и новых записей бывшим участником, а также защиту ownerId и subscriberCount. Ожидают CI; Production/staging gates не закрыты.
- **RC-S07:** в RELEASE_CANDIDATE_CHECKLIST.md добавлен отдельный staging acceptance для ролей групп/каналов, защиты владельца, атомарности подписчиков и немедленного отзыва доступа после исключения/отписки. Статус NOT TESTED.
- **Storage negative regression (24.11):** добавлены Emulator tests на отказ пустых объектов и небезопасных object ID. MIME allowlist/active-content покрыты отдельным тестом; malformed MIME fixtures удалены, поскольку SDK нормализует часть значений. Первый прогон выявил нестабильный fixture, он скорректирован; Quality CI #45354538194 завершился PASS. CORS и Storage Production gate остаются NOT TESTED/BLOCKED.
- **RC-S08:** добавлен staging-only Storage attachment lifecycle gate: upload/read/delete, CORS, MIME/size, access revocation, orphan cleanup и legacy token URL inventory. Production Storage остаётся выключенным; статус NOT TESTED.
- **Attachment recovery (RC-S09):** добавлен staging/Emulator acceptance для quota, permission-denied, network interruption, uncertain Firestore commit, ограниченного retry, partial batch и cleanup queue. Добавлена отдельная quota error copy; quota-exceeded блокирует автоматический повтор. Статус NOT TESTED.
- **Attachment validation/retry fix (24.11):** локальные ошибки размера/MIME/формата помечаются invalid-argument; автоматический retry разрешён только для явно известных временных ошибок, неизвестные и uncertain-commit ошибки требуют ручной проверки. FileReader failure классифицирован отдельно. Добавлены регрессионные unit tests.
- **Quality CI (24.11):** прогон #45352444131 выявил одну регистрозависимую проверку в attachmentErrors; исправлено в PR #165 коммитом `31376cb`. Финальный PR run #45354538194 — PASS: unit, browser, Firebase Rules, auth, chat E2E и build.
- **PR #165:** MERGED в `main` (squash), merge commit `2c16a7f`. Исправления retry policy и RC-документации теперь в основной ветке.
- **PR #166:** MERGED в `main` (squash), merge commit `82559b6`. Добавлена test-only диагностика регистрации: при повторном сбое E2E отчёт сохранит исходную ошибку Auth и результат записи профиля. Production auth/profile logic и Firebase Rules не менялись.
- **Quality PR #166:** [run #45356599939](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45356599939) — PASS по всем шагам: unit, browser, Rules, Auth, двухаккаунтный Chat E2E и build. Предыдущий сбой регистрации не воспроизвёлся.
- **Post-merge main verification:** Quality [#45357132903](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45357132903) — PASS; unit, browser, Rules, Auth, Chat E2E и build прошли на SHA `82559b68cd0fa2723d2ad65486a33e777a317465`. GitHub Pages [#45357132913](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45357132913) — build и deploy PASS на том же SHA.
- **PR #165:** исправлена retry policy для блокированных/небезопасных legacy media MIME; неизвестные и uncertain-commit ошибки не повторяются автоматически. Объединён в main.
- **PR #166:** добавлена test-only диагностика частичной регистрации для Chat E2E; Production Auth/Profile и Rules не менялись. Объединён в main.
- **PR #167–#168:** branch inventory и классификация исторических refs обновлены; автоудаление новых merged head branches проверено. 158 refs описаны в [docs/BRANCH_CLEANUP_AUDIT.md](docs/BRANCH_CLEANUP_AUDIT.md); 3 callable prototype refs сохранены как архив из-за Spark/Cloud Functions blocker. Старые refs физически не удалены — нужен GitHub UI или отдельный авторизованный workflow.
- **PR #169:** `PROJECT_SPEC.md` синхронизирован с фактическим RC состоянием и ручными/staging gates; merge commit `e79a846`.
- **PR #171:** обновлены RC evidence и ROADMAP после PR #168–#169; добавлено подтверждение владельца от 24.11.2026 для базовой двухаккаунтной smoke-проверки RC-P01–P06. RC-P07–P14 и RC-S01–S09 остаются открытыми.
- **Post-merge main after PR #171:** Quality [#45364704535](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45364704535) — PASS на SHA `731d350`; unit, Playwright browser (включая offline queue), Rules, Auth, Chat E2E и build прошли. Pages [#45364704586](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45364704586) — PASS. Offline browser fixture подтверждает очередь/reopen/multi-tab/restart на тестовом sink, не реальную Firebase Production доставку.
- **Main verification before PR #170:** Quality CI [#45360217395](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45360217395) — PASS; Pages [#45360215911](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45360215911) — PASS на SHA `4760269f03b6414616794a6f6cd277c8d76a476f`.
- **Post-merge verification after PR #169:** Quality [#45361234527](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45361234527) — PASS; unit, browser, Rules, Auth, Chat E2E и build завершились успешно. GitHub Pages [#45361234528](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45361234528) — build/deploy PASS на SHA `e79a8467213d9bac32c8ad4598675e87692776cb`.

- **PR #177 / Auth registration race fix (30.11):** AuthService теперь публикует подтверждённый Firebase User в `currentUser` до уведомления App после регистрации и восстановления профиля. PR #177 merged: `6abd8b3`. Quality CI PR #177 [#46440445690](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46440445690) — PASS; post-merge Quality [#46441090335](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46441090335) и Pages [#46441090318](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46441090318) — PASS на одном SHA. Ручная legacy/staging приёмка остаётся открытой.

- **Post-merge verification after PR #178 (01.12):** Release checklist/Roadmap evidence update merged as `907db39aa66632f7571c5c01e8b26ea581d4b317`. Quality CI [#46660913067](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46660913067) PASS and GitHub Pages build/deploy [#46660912587](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46660912587) PASS on the same main SHA. Manual RC-P07–P14 and staging/security/legacy RC-S01–S09 remain open; release remains NO-GO.

## Следующие задачи — без расширения scope

**Контроль:** все ручные результаты заносить в [RC checklist](docs/RELEASE_CANDIDATE_CHECKLIST.md) со статусом PASS / FAIL / BLOCKED / NOT TESTED; ничего не считать пройденным без наблюдения.
1. Ручная smoke-проверка на двух независимых аккаунтах в специально созданных временных тестовых чатах.
2. Проверка offline → reconnect, повторного открытия вкладки, переключения аккаунтов и legacy queue migration.
3. Ручная проверка legacy registration/profile recovery.
4. Accessibility приёмка: мобильные размеры, клавиатура, screen reader.
5. Финальная сверка Production Rules и RC checklist.
6. После приёмки — релиз 1.0; новые функции переносить в backlog 1.1.

## Известные ограничения
- Обычные сообщения не имеют E2EE — не использовать для чувствительной переписки.
- Firebase Storage выключен до отдельной staging-проверки.
- Серверные push, MFA, звонки и E2EE исключены из 1.0.
- Production ручная проверка разрешена только в изолированных временных тестовых чатах, без чувствительных данных и без destructive actions.
- Исторические ветки классифицированы в [docs/BRANCH_CLEANUP_AUDIT.md](docs/BRANCH_CLEANUP_AUDIT.md). Автоудаление новых head branches после merge включено и проверено; старые refs ещё не удалялись, поскольку доступный GitHub connector не предоставляет операцию удаления refs.

## Definition of Done
Vortex 1.0 закрывается только после выполнения P0, проверки оставленных P1, отсутствия критических/высоких security-дефектов, прохождения staging/ручной двухаккаунтной матрицы, доступности на мобильном и desktop, воспроизводимого CI/build и явного принятия Release Candidate владельцем.
