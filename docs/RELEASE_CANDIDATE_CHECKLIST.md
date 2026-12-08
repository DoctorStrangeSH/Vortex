# Vortex 1.0 — Release Candidate Acceptance Checklist

> **Статус:** RC NOT ACCEPTED · **Дата:** 30.11.2026  
> Единственный scope: [PROJECT_SPEC.md](PROJECT_SPEC.md). Операционный статус: [ROADMAP.md](../ROADMAP.md). Этот чек-лист разделяет факты CI, ручную проверку и решения владельца. Никакой пункт не закрывается «по умолчанию».

## A. Автоматические доказательства — выполнено

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-01 | Quality CI на актуальном main | **PASS** | [#45195181299](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45195181299), SHA `bbbb9a3569416baf0c917c95f28a05ad595b4c9d` |
| AUTO-02 | GitHub Pages build/deploy на том же SHA | **PASS** | [#45195181874](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45195181874) |
| AUTO-03 | Offline Queue, 100 раундов, два tab context | **PASS** | [#45181260085](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45181260085): 200/200 persisted, 200/200 delivered |
| AUTO-04 | Восстановление после tab reopen и browser process restart; fallback без Web Locks | **PASS** | Browser logs #45181260085 |
| AUTO-05 | Firebase Rules Emulator, Auth Emulator, Chat E2E, production build | **PASS** | Quality workflow #45195181299 |
| AUTO-06 | Изменения Offline Queue в main | **MERGED** | [PR #164](https://github.com/DoctorStrangeSH/Vortex/pull/164), squash `a2936bd4f9224a2420c4527eca2f475d11284dcd` |

> Эти проверки не означают, что staging, реальные legacy accounts, production Security Rules и ручная доступность приняты.

## A.1. Повторная проверка после обновления runbook

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-07 | Quality CI на актуальном main с RC runbook | **PASS** | [#45241337818](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45241337818), SHA `68a597ecd9892dabdf82beb1364ec1ef361b4d20` |
| AUTO-08 | GitHub Pages build/deploy на том же SHA | **PASS** | [#45241337712](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45241337712) |
| AUTO-09 | Диагностика регистрации и двухаккаунтный Chat E2E на PR #166 | **PASS** | [#45356599939](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45356599939): unit, browser, Rules, Auth, Chat E2E и build PASS |
| AUTO-10 | Диагностические тесты объединены в main | **MERGED** | [PR #166](https://github.com/DoctorStrangeSH/Vortex/pull/166), squash `82559b68cd0fa2723d2ad65486a33e777a317465` |
| AUTO-11 | GitHub Pages build/deploy после PR #166 | **PASS** | [#45357132913](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45357132913), main SHA `82559b68cd0fa2723d2ad65486a33e777a317465` |
| AUTO-12 | Post-merge Quality CI на main после PR #166 | **PASS** | [#45357132903](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45357132903), unit, browser, Rules, Auth, Chat E2E и build PASS |

> Post-merge Quality workflow [#45357132903](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45357132903) также завершился PASS. AUTO-09–AUTO-12 подтверждают только автоматические проверки и публикацию; ручная/staging приёмка остаётся обязательной.

## A.2. Актуальные доказательства после PR #165–#169 (24.11.2026)

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-13 | Quality CI на main после branch audit PR #168 | **PASS** | [#45360217395](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45360217395), SHA `4760269f03b6414616794a6f6cd277c8d76a476f`: unit, browser, Rules, Auth, Chat E2E и build PASS |
| AUTO-14 | GitHub Pages build/deploy после PR #168 | **PASS** | [#45360215911](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45360215911), main SHA `4760269f03b6414616794a6f6cd277c8d76a476f` |
| AUTO-15 | Документация PROJECT_SPEC синхронизирована с актуальным RC/branch audit | **MERGED** | [PR #169](https://github.com/DoctorStrangeSH/Vortex/pull/169), squash `e79a8467213d9bac32c8ad4598675e87692776cb` |
| AUTO-16 | Quality CI для PR #169 | **PASS** | [#45360820955](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45360820955): unit, browser, Rules, Auth, Chat E2E и build PASS |

> AUTO-13–AUTO-16 подтверждают состояние кода/документации и автоматические проверки. Post-merge Quality CI [#45361234527](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45361234527) и Pages workflow [#45361234528](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45361234528) завершились PASS на SHA `e79a8467213d9bac32c8ad4598675e87692776cb`. Они не заменяют ручную/staging приёмку.

## A.3. Актуальный main после PR #171 — Offline Queue browser coverage (24.11.2026)

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-17 | Offline Queue browser smoke: offline → online, duplicate retry, account ownership, same-account multi-tab concurrency, no-Web-Locks fallback, tab reopen и полный Chromium process restart | **PASS** | [Quality CI #45364704535](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45364704535), main SHA `731d3500b0ecb6d39b1d16569517227ee9e66e35`; шаг `npm run test:browser` PASS; сценарий `tests/browser/offline-queue.smoke.mjs` |
| AUTO-18 | Post-merge GitHub Pages build/deploy после PR #171 | **PASS** | [#45364704586](https://github.com/DoctorStrangeSH/Vortex/actions/runs/45364704586), main SHA `731d3500b0ecb6d39b1d16569517227ee9e66e35` |

> **Ограничение AUTO-17:** Playwright использует browser offline emulation и тестовый idempotent sink в localStorage; это подтверждает клиентскую очередь, persistence, ownership и retry logic в browser fixture, но не реальную доставку через Firebase/Production. Поэтому RC-P07–P10 остаются NOT TESTED до ручного Production smoke, а RC-S04/RC-S05 — до отдельного контролируемого staging/Emulator acceptance.

## A.4. Accessibility regression fixes merged on main (30.11.2026)

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-19 | Dialog focus trap: исключение всех отрицательных tabindex из последовательной навигации | **PASS · MERGED** | [PR #172](https://github.com/DoctorStrangeSH/Vortex/pull/172), [Quality CI #46432696778](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46432696778), squash в main SHA `0c45116f970595aabddc85252597a52f4d82d7ba` |
| AUTO-20 | ReactionPicker: восстановление фокуса при размонтировании; browser smoke test через Vite fixture | **PASS · MERGED** | [PR #173](https://github.com/DoctorStrangeSH/Vortex/pull/173), [Quality CI #46433800994](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46433800994), squash в main SHA `57708486f23a5780d320162da5e8030ea5c5c206` |

> AUTO-19/20 подтверждают автоматические проверки на PR. Они не закрывают ручные RC-P11–P13: мобильная приёмка, полная клавиатурная проверка и NVDA/VoiceOver остаются NOT TESTED до фактического прогона владельцем.

## A.5. Post-merge verification after PR #174 (30.11.2026)

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-21 | Quality workflow на main `94498daca1cacb907f4fcde2646d987f68b0ffc7` | **PASS** | [Quality CI #46436168318](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46436168318): npm ci, unit, browser, Firebase Rules, Auth, Chat E2E и build — success |
| AUTO-22 | GitHub Pages build и deploy на том же main SHA | **PASS** | [Pages workflow #46436168275](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46436168275): build, upload artifact и deploy — success |

> Эти результаты подтверждают CI и публикационный workflow на указанном commit. Они не подтверждают фактическую визуальную проверку опубликованного сайта на устройствах владельца и не закрывают RC-P07–P14 или staging/security gates RC-S01–S09.

## A.6. Offline Queue browser-test scope clarification (30.11.2026)

The automated browser test `tests/browser/offline-queue.smoke.mjs` uses real Chromium offline emulation, two browser pages, durable browser storage and the production `OfflineService` implementation. However, its fixture `tests/browser/offline-queue.jsx` overrides `service.executeAction` with a localStorage-backed fake remote-message store that models create-if-absent behavior. It does **not** call Firebase Auth, Firestore, or the production message service.

| ID | Проверка | Результат | Граница доказательства |
| --- | --- | --- | --- |
| AUTO-23 | Offline Queue persistence, reconnect, account ownership, retry and duplicate protection in Chromium fixture | **PASS · AUTOMATED** | [Quality CI #46437252541](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46437252541); real browser offline emulation, but mocked remote delivery |
| RC-P07 | Actual Firebase delivery after reconnect between two independent authenticated accounts | **NOT TESTED** | Requires owner-run manual Production smoke or approved Firebase staging integration test; do not infer PASS from AUTO-23 |

**Acceptance boundary:** AUTO-23 verifies client queue behavior and the test model's idempotent sink. It does not prove Firestore transaction behavior, Firebase Auth session continuity, Firestore Security Rules for the real message write, actual remote delivery, or server-side duplicate prevention. Keep RC-P07 open until a real Firebase-backed test is observed and recorded. Do not change production data or use a real work chat.

## A.7. Доставка из двух вкладок в Firebase Emulator (08.12.2026)

Сценарий в `tests/browser/chat-screen-emulator.smoke.mjs` дополняет AUTO-23. Отправитель открывает две вкладки в одном профиле, получатель работает в независимом профиле. В офлайне каждая вкладка добавляет своё сообщение в очередь. Получатель не видит ни одного до восстановления сети. После reconnect обе очереди пустеют, а после перезагрузки у получателя остаётся ровно по одной копии каждого сообщения.

Здесь используются штатный клиент Vortex и эмуляторы Firebase Auth, Firestore и Storage, а не заглушка доставки. На опубликованный сайт и отдельный Firebase staging этот результат не распространяется; ручные RC-P07–P10 остаются открытыми.

## A.8. Смена аккаунта с непустой очередью в Firebase Emulator

Автотест `tests/browser/chat-screen-emulator.smoke.mjs`: А ставит сообщение в очередь без сети и выходит до восстановления связи. Б входит в том же профиле браузера и успешно отправляет контрольное сообщение, но не видит черновик или очередь А и не отправляет сообщение А. Когда А снова входит, получатель видит ровно одно сообщение от А, а отдельный черновик остаётся в поле ввода А.

Это проверка поведения приложения и локальной очереди, а не шифрования локального хранилища и не замена ручного RC-P10: опубликованная версия и staging здесь не используются.

## A.9. Экран «Пока нет связи» после перезагрузки

Сборка, которую уже открывали онлайн, показывает отдельный экран Vortex при перезагрузке без сети. Сервис-воркер обслуживает только входную страницу и не сохраняет переписку, учётные данные или ответы Firebase. Читать историю и входить в аккаунт без связи этот экран не позволяет. После восстановления сети он повторно открывает приложение; кнопка «Попробовать снова» позволяет повторить вручную.

Локальная проверка: `npm run test:e2e:offline-screen` собирает отдельную тестовую версию под `/Vortex/` с Firebase Emulator. Она проверяет офлайн-экран, повторную попытку, автоматический возврат в чат-приложение и доставку ранее поставленного в очередь сообщения без дубля после перезагрузки получателя. Рабочий сайт, staging и физические устройства этой проверкой не покрываются.

## B. Разрешённая ручная smoke-проверка на текущем Production

**Граница безопасности:** только два добровольных тестовых аккаунта и специально созданные временные тестовые чаты; без чувствительных данных. Не выполнять нагрузочные тесты, миграции, чужие access-denial проверки, mass deletion, изменение Firebase Rules/тарифа/Storage. Для security-negative, destructive и migration test используйте Firebase Emulator/отдельный staging.

Для каждого сценария записывать **PASS / FAIL / BLOCKED / NOT TESTED**, браузер, устройство, дату, краткое наблюдение, ссылку на issue (если FAIL). По умолчанию все статусы **NOT TESTED**.

| ID | Сценарий | Что проверить | Статус |
| --- | --- | --- | --- |
| RC-P01 | Вход двух аккаунтов | A и B входят в независимых браузерных профилях, без перекрёстной сессии | PASS — подтверждено владельцем 24.11.2026 |
| RC-P02 | Личный чат | A создаёт тестовый диалог с B; B видит его; A/B отправляют по 1 обычному сообщению | PASS — подтверждено владельцем 24.11.2026 |
| RC-P03 | Realtime | Второй аккаунт получает сообщение без перезагрузки | PASS — подтверждено владельцем 24.11.2026 |
| RC-P04 | История и UI | После перезагрузки оба видят корректную историю и порядок; текст не вылезает за экран | PASS — подтверждено владельцем 24.11.2026 |
| RC-P05 | Read receipts | B открывает сообщение; A видит корректное прочтение, без чужого статуса | PASS — подтверждено владельцем 24.11.2026 |
| RC-P06 | Изменить/удалить своё | Временное тестовое сообщение редактируется и удаляется только своим автором | PASS — подтверждено владельцем 24.11.2026 |
| RC-P07 | Offline → reconnect | A временно отключает сеть, отправляет **одно** тестовое сообщение, восстанавливает сеть; B получает его ровно один раз | NOT TESTED |
| RC-P08 | Reopen while offline | A отключает сеть, отправляет **одно** тестовое сообщение, обновляет вкладку и восстанавливает сеть; сообщение не теряется и не дублируется | NOT TESTED |
| RC-P09 | Multi-tab | Одна учётная запись A в двух вкладках: по одному тестовому сообщению из каждой при offline, затем reconnect; оба доставлены однократно | NOT TESTED |
| RC-P10 | Account switching | A выходит, B входит на том же устройстве; личные чаты A не отображаются как B, очередь A не отправляется от B | NOT TESTED |
| RC-P11 | Мобильный UI | На узком экране доступны кнопки, ввод, меню, модальные окна, обратная навигация; без перекрытий | NOT TESTED |
| RC-P12 | Keyboard | Tab/Shift+Tab, Enter, Escape, фокус модального окна и меню работают без мыши | NOT TESTED |
| RC-P13 | Screen reader | Поля имеют доступные имена, сообщения об ошибках читаются, порядок фокуса разумен | NOT TESTED |
| RC-P14 | Группы/каналы P1 | Если оставлены включёнными в 1.0: на тестовой группе проверить вступление/выход, роль администратора, публикацию в тестовом канале | NOT TESTED |

> **Результат владельца от 24.11.2026:** два реальных аккаунта проверены, пользователь сообщил «всё работает нормально». RC-P01–P06 отмечены PASS по этому подтверждению. Браузер/устройство и отдельные шаги не были записаны; это не закрывает RC-P07–P14 и staging gates RC-S01–S09.

Если приложение хранит тестовую offline queue с сообщением, **не очищайте localStorage, cookies, site data и профиль браузера** до разрешения доставки. Не делайте принудительную очистку ради «исправления».

## B.1. Порядок выполнения первой двухаккаунтной сессии (RC-P01–RC-P06)

Эта инструкция описывает базовую сессию RC-P01–P06, которую владелец подтвердил как успешную 24.11.2026. Подробные сведения об устройстве/браузере не зафиксированы; оставшиеся сценарии матрицы B проверяются отдельно.

**Подготовка:** два добровольных участника (A и B), два независимых профиля браузера или устройства. Открыть [Production Vortex](https://doctorstrangesh.github.io/Vortex/) в каждом профиле. Использовать только новый временный тестовый диалог, нейтральные сообщения «RC-A-01» и «RC-B-01», не вводить рабочие/личные сведения. Записать дату, браузеры и ширину экрана. Не очищать данные сайта, пока есть недоставленные сообщения.

| Шаг | Проверка | Минимальный наблюдаемый критерий |
| --- | --- | --- |
| 1 | RC-P01 | A и B одновременно авторизованы в независимых профилях, имя и список чатов не перепутаны |
| 2 | RC-P02 | A открывает диалог с B по `@username`; обе стороны видят один тестовый чат и собственные сообщения |
| 3 | RC-P03 | При открытом чате B получает «RC-A-01» без reload; A аналогично получает «RC-B-01» |
| 4 | RC-P04 | После обычного reload история на обоих устройствах сохраняет текст, авторов и порядок; на узком viewport нет горизонтального обрезания |
| 5 | RC-P05 | После открытия B тестового сообщения A видит корректный read receipt, без отметок для сообщений, которые B не прочитал |
| 6 | RC-P06 | A редактирует и удаляет **только собственное тестовое сообщение**; у B изменение/удаление отображается корректно |

**Фиксация:** RC-P01–P06 уже отмечены PASS по подтверждению владельца от 24.11.2026. При следующем повторном прогоне можно добавить браузер/устройство и подробные наблюдения. Один успешный базовый прогон не закрывает RC-P07–P14.

**Следующая сессия:** RC-P07–P10 (offline/reopen/multi-tab/account switching) запускается отдельно, по одному тестовому сообщению согласно матрице. RC-P11–P13 проверяются на целевых размерах 320/360/390/768/1024/1440 CSS px, с клавиатурой и screen reader. RC-P14 проверяется только для оставленных включёнными P1 возможностей. Security-negative, миграции и destructive проверки остаются исключительно в staging/Emulator.

## B.2. Порядок offline/reconnect-сессии (RC-P07–RC-P10)

Эта инструкция уточняет матрицу B и не меняет статусы до фактического наблюдения. Проводить **после** успешной базовой сессии RC-P01–P06, в том же временном тестовом чате.

**Подготовка:** сохранить список уже доставленных тестовых сообщений; убедиться, что очередь пуста и оба аккаунта онлайн. Использовать только один короткий маркер на сценарий: `RC-OFFLINE-07`, `RC-REOPEN-08`, `RC-TAB-09A`, `RC-TAB-09B`. Для отключения сети использовать DevTools → Network → Offline только в тестовом профиле A. После каждого сценария вернуть Online и дождаться подтверждения доставки до следующего шага.

| Шаг | Проверка | Безопасная процедура и критерий |
| --- | --- | --- |
| 1 | RC-P07 | Перевести A в Offline, отправить одно `RC-OFFLINE-07`, вернуть Online. B должен получить его ровно один раз; A должен увидеть подтверждённое состояние отправки |
| 2 | RC-P08 | Снова Offline, отправить одно `RC-REOPEN-08`, обновить только вкладку A, пока сеть отключена, затем вернуть Online. Сообщение должно сохраниться и прийти B ровно один раз |
| 3 | RC-P09 | Открыть две вкладки A одного профиля. При Offline отправить из первой `RC-TAB-09A`, из второй `RC-TAB-09B`; вернуть Online. B получает оба сообщения ровно по одному разу, порядок и автор корректны |
| 4 | RC-P10 | Только после полного опустошения очереди A выйти из аккаунта и войти аккаунтом B в том же профиле. У B не должны отображаться личные чаты A; не должно быть отправки сообщений от имени B из сессии A |

**Стоп-условия:** если сообщение не доставилось, появилось больше одного экземпляра, очередь показывает pending/failed либо состояние непонятно — прекратить следующий шаг, оставить профиль и site data нетронутыми, записать время/наблюдение. Не очищать localStorage, IndexedDB, cookies, кэш, не удалять чат и не повторять отправку «для проверки». Сначала сохранить диагностические сведения без токенов и личного содержимого.

**Граница P10:** Production smoke подтверждает только видимую изоляцию сессий/списка чатов после чистого выхода. Проверка, что недоставленная очередь A не может быть отправлена от имени B, относится к RC-S04/контролируемому staging или Emulator; специально оставлять pending-сообщения перед выходом из Production запрещено.

**Запись:** обновить статусы RC-P07–P10 только после наблюдения; указать браузер, устройство, вкладки и результат доставки. PASS одного сценария не закрывает остальные.

## C. Только staging / Emulator / отдельный аудит

| ID | Gate | Статус |
| --- | --- | --- |
| RC-S01 | Отдельный staging Firebase; синхронизация Firestore/Storage Rules, доступы, настройки и откат | NOT TESTED |
| RC-S02 | Запрет постороннему читать чужие чаты/профили/файлы и менять членство; прямые запросы и denial tests | NOT TESTED |
| RC-S03 | Существующие legacy аккаунты, частичная регистрация и username claim recovery | NOT TESTED |
| RC-S04 | Миграция старой очереди на контролируемом профиле с резервной копией и проверкой сохранения ID | NOT TESTED |
| RC-S05 | Quota/permission-denied/storage-failure, recoverability, rollback и проверка отсутствия потери данных | NOT TESTED |
| RC-S06 | Финальная сверка утверждённых Production Rules с versioned rules (только чтение; без публикации) | NOT TESTED |
| RC-S07 | Group/channel roles, owner protection, subscriberCount invariants and immediate access revocation after removal/unsubscribe | NOT TESTED |
| RC-S08 | Storage upload/read/delete lifecycle, MIME/size boundaries, CORS, membership revocation and legacy token-link inventory | NOT TESTED |
| RC-S09 | Attachment failure recovery: quota, permission denial, network interruption, uncertain commit, bounded retry and no duplicate/lost message | NOT TESTED |

### C.2. Group / channel roles and access revocation (RC-S07) — staging only

Использовать два владельческих/административных и два обычных тестовых аккаунта, отдельную тестовую группу и канал. Не использовать реальные чаты или сотрудников.

1. Создать группу A с владельцем A, администратором B и участниками C/D. Проверить, что только владелец управляет списком admins; delegated admin не может назначить/снять администратора или удалить владельца.
2. Проверить, что администратор может удалить обычного участника, но не владельца и не другого администратора; участник может выйти только сам.
3. После удаления C проверить прямыми запросами, что C теряет чтение документа группы и старых сообщений, не может читать историю, отправлять/редактировать сообщения или менять участников. B и оставшиеся участники сохраняют доступ.
4. Создать канал с владельцем A и подписчиками B/C. Подписчик не может публиковать, менять ownerId/admins/subscriberCount, удалять другого подписчика или менять только один из participants/subscribers.
5. Проверить самостоятельную отписку B: participants, subscribers и subscriberCount меняются атомарно. После отписки B теряет чтение канала и сообщений и не может публиковать; A сохраняет доступ и публикацию.
6. Повторить негативные операции прямыми Firestore SDK/API вызовами из тестового клиента, а не только через UI; сохранить только обезличенные результаты.

**PASS:** все положительные и отрицательные сценарии воспроизводимы на staging, после удаления/отписки доступ отзывается немедленно, счётчик соответствует subscribers.size(), владелец остаётся защищён. При любом несоответствии — FAIL/BLOCKED; не ослаблять Rules для обхода.

Если отдельного staging нет, эти пункты остаются **BLOCKED**, а не автоматически закрываются успешным Production smoke или Emulator CI.

### C.3. Storage attachment lifecycle (RC-S08) — staging only

Подробная инструкция и браузерная матрица: [docs/STORAGE_STAGING_CHECKLIST.md](STORAGE_STAGING_CHECKLIST.md). Использовать только отдельный staging Firebase project/bucket и два временных тестовых аккаунта. Не включать Storage в Production и не менять Production CORS/Rules.

1. Проверить точные staging project ID, bucket, опубликованные Storage/Firestore Rules, CORS origins и backup/rollback перед тестом.
2. Отправить PNG и обычный файл из A в B; подтвердить, что Firestore хранит `storagePath` и пустой `fileData`, а не постоянный download token URL. B должен получить байты после reload.
3. Проверить отказ пустой загрузки, неверного MIME, запрещённых активных типов, неверного владельца пути, неучастника, повторной загрузки поверх существующего объекта и превышения согласованного лимита.
4. Удаление сообщения и удаление объекта проверить раздельно: живое сообщение не должно остаться без вложения; orphan cleanup доступен только владельцу объекта, в том числе после выхода из чата.
5. После исключения B из группы повторить metadata/read/download из старой вкладки и после reload — доступ должен быть отклонён. Оставшийся участник сохраняет чтение.
6. Проверить реальные браузерные CORS GET-запросы, ошибки сети/quota/permission-denied, повторную попытку, отсутствие зависшего индикатора и отсутствие утечки токенов в Firestore/логи.
7. Составить инвентаризацию legacy download URLs без вывода самих токенов; не отзывать и не переписывать их массово. Любая миграция — отдельный согласованный план с резервной копией и rollback.

**PASS:** все позитивные/негативные операции воспроизводимы на staging в двух независимых профилях, CORS работает только для согласованных origins, исключённый пользователь теряет доступ, удаление не ломает живые сообщения, legacy URLs инвентаризированы без destructive изменений. При любом сбое — FAIL/BLOCKED и откат только staging-флага.

### C.4. Attachment failure recovery (RC-S09) — Emulator / staging

Использовать отдельный staging/Emulator и временные тестовые аккаунты. Не создавать искусственные quota incidents в Production и не удалять пользовательские данные.

1. **Permission denied:** отозвать доступ тестовому аккаунту; убедиться, что интерфейс сообщает об отсутствии доступа и не предлагает бесконечный retry.
2. **Invalid file:** выбрать файл выше лимита и файл с запрещённым/некорректным MIME; интерфейс показывает причину и не предлагает бессмысленный повтор. Повторные попытки доступны только для исправленного файла.
3. **Quota exceeded:** смоделировать код ошибки на уровне сервиса/теста; убедиться, что показано отдельное сообщение о квоте и автоматическая повторная загрузка отключена.
4. **Network interruption:** оборвать соединение до завершения Storage upload; файл остаётся в состоянии ошибки, повтор доступен только после восстановления связи.
5. **Unknown Firestore commit:** оборвать подтверждение после возможной записи сообщения; приложение не удаляет потенциально используемый Storage object и не предлагает слепую повторную отправку.
6. **Confirmed absent commit:** если lookup однозначно подтвердил отсутствие сообщения, допускается одна повторная запись с тем же message ID; бесконечный цикл запрещён.
7. **Partial batch:** при ошибке второго/третьего файла ранее отправленные не дублируются; пользователь видит число успешных отправок и повторяет только оставшиеся файлы.
8. **Cleanup failure:** при временной ошибке удаления путь остаётся в локальной очереди; object-not-found считается уже очищенным; повреждённая очередь не перезаписывается без восстановления.
9. **Recovery:** после возврата сети повторить допустимые операции; сверить Firestore message IDs и Storage object paths, убедиться в отсутствии дублей, orphan leaks и потерянных сообщений.

**Дополнительная проверка retry allowlist:** смоделировать известные временные коды (`storage/network-request-failed`, `storage/retry-limit-exceeded`, `unavailable`, `deadline-exceeded`, `aborted`, `attachment/read-failed`) — повтор разрешён ограниченно; для неизвестного кода — повтор отключён и показана инструкция проверить файл/соединение. Для uncertain commit повтор запрещён до проверки истории чата.

**PASS:** ошибки классифицированы правильно, quota/permission/invalid/unknown не запускают автоматический retry, только allowlist временных ошибок повторяется ограниченно, uncertain commit не создаёт дубль и не удаляет потенциально привязанный файл, очередь очистки сохраняет данные до подтверждённого результата. Все сценарии должны быть зафиксированы на staging/Emulator.

## B.3. Ручная проверка адаптивности и доступности (RC-P11–RC-P13)

Инструкция уточняет матрицу B; все статусы остаются NOT TESTED до фактического наблюдения. Проверять только добровольные тестовые аккаунты и временный тестовый чат.

### RC-P11 — размеры экрана и сенсорное управление
- Проверить ширины viewport: 320, 360, 390, 768, 1024 и 1440 CSS px.
- На каждом размере открыть список чатов, личный чат, поиск пользователя, меню профиля и каждое доступное модальное окно.
- Проверить, что заголовок, поле ввода, кнопки отправки/закрытия и навигация доступны; текст не перекрывается, горизонтальная прокрутка страницы не появляется без необходимости.
- Проверить длинное сообщение, длинный username, пустое состояние, ошибку сети и клавиатуру экранной клавиатуры на телефоне.
- На сенсорном экране проверить, что интерактивные элементы можно нажать без точного попадания в мелкие соседние controls.

### RC-P12 — клавиатура
- Перезагрузить страницу и не использовать мышь.
- Пройти интерактивные элементы клавишами Tab и Shift+Tab; видимый фокус не должен исчезать или перескакивать в неожиданную область.
- Открыть меню и диалог клавиатурой; Enter/Space активируют элементы, Escape закрывает верхний диалог/меню, если это ожидаемое поведение.
- При открытом модальном окне фокус остаётся внутри него; после закрытия возвращается к элементу, который открыл окно.
- Нельзя оставлять клавиатурный фокус за закрытым overlay или в скрытом элементе.

### RC-P13 — screen reader
- Проверить актуальным доступным screen reader (например, NVDA + Firefox/Chrome либо VoiceOver + Safari).
- Поля ввода имеют понятные доступные имена и инструкции; кнопки объявляют действие, а не только иконку.
- Ошибки формы, состояние отправки и результат действия объявляются без необходимости угадывать цвет/иконку.
- Новое входящее сообщение не должно бесконечно или дублирующе озвучиваться; порядок чтения соответствует визуальному порядку.
- Декоративные иконки не создают лишних повторяющихся объявлений.

**Запись:** для каждого ID указать ОС, браузер, screen reader (если применимо), viewport, шаги и фактический результат. При FAIL приложить только обезличенное описание; не прикладывать содержимое личных чатов. Не менять статус на PASS по результатам одного размера или одного браузера.

## C.1. Legacy registration / profile recovery (RC-S03) — staging only

**Запрещено проводить recovery-эксперименты на Production.** Нужен отдельный Firebase staging project с тестовыми Auth/Firestore данными, Emulator Suite либо одноразовые тестовые учётные записи. Не импортировать реальные пароли, токены, email коллег или содержимое рабочих профилей. До теста сохранить экспорт/backup staging-данных и записать project ID, чтобы не перепутать окружения.

1. **Чистая регистрация:** создать тестовый аккаунт A с новым username; проверить, что Auth UID, private profile, public profile и username claim связаны корректно.
2. **Конфликт username:** попытаться зарегистрировать B с тем же нормализованным username; ожидается отказ без присвоения claim A, без перезаписи профиля A и без создания второго Auth UID из-за повторного submit.
3. **Повторный вход:** выйти и войти A; приложение не должно повторно запрашивать имя/username и не должно создавать новый профиль.
4. **Частичная регистрация:** в staging/Emulator смоделировать Auth account без завершённого profile/claim; войти тем же UID и продолжить через «Завершить регистрацию», не создавая второй Auth account.
5. **Существующий claim того же UID:** восстановление допускается только при точном совпадении UID и нормализованного username; операция должна быть идемпотентной.
6. **Чужой/повреждённый claim:** конфликтующий UID, несовпадающее имя и malformed claim должны приводить к безопасному отказу; существующая запись не перезаписывается, публичный профиль не раскрывает приватные поля.
7. **Публичная/приватная граница:** публичный поиск показывает только разрешённые поля; email и приватные данные остаются недоступны публичному клиенту.
8. **Rollback:** восстановить staging snapshot и повторить контрольную проверку; убедиться, что восстановление не затронуло другие тестовые UID.

**Критерий PASS:** все сценарии 1–8 имеют зафиксированные результаты и воспроизводимы; в логах нет секретов; Security Rules не ослаблялись. Любой конфликт, требующий ручного перезаписывания claim, — FAIL/BLOCKED и отдельный дефект, а не повод обходить защиту.

**Важно:** успешный Emulator run подтверждает тесты правил/логики, но не реальное состояние legacy Production документов. RC-S03 остаётся NOT TESTED до staging-проверки с отдельными данными и согласованного отчёта. Никаких production migrations или bulk repairs в рамках этой приёмки.

## D. Решение о выпуске

- [x] Изменения Offline Queue объединены с main.
- [x] Quality CI, browser stress, Auth, Rules, Chat E2E и build на main завершились успешно.
- [x] GitHub Pages deployment завершился успешно.
- [x] Базовая двухаккаунтная smoke-проверка RC-P01–P06 подтверждена владельцем 24.11.2026.
- [ ] Остальные ручные сценарии RC-P07–P14 пройдены.
- [ ] Staging/security/legacy и rollback gates C закрыты или документировано принято отдельное решение в рамках PROJECT_SPEC.
- [ ] Для включённых P1 проведена ручная проверка; непроверенные функции выключены или перенесены за пределы 1.0.
- [ ] Нет P0 / high security блокеров.
- [ ] Владелец явно принимает RC.
- [ ] Только после принятия RC — тег v1.0.0 и post-deploy smoke.

**Вердикт на 30.11.2026: NO-GO.** CI и Pages после PR #174 — PASS; ручные RC-P07–P14 и staging/security gates RC-S01–S09 остаются открытыми. Базовая двухаккаунтная проверка RC-P01–P06 подтверждена владельцем; offline/reconnect, multi-tab, account switching, mobile/accessibility и staging/аудитные ворота остаются открытыми.

## E. Шаблон записи наблюдения

```text
ID: RC-P07
Статус: PASS | FAIL | BLOCKED | NOT TESTED
Дата и браузер:
Устройство/ширина экрана:
Аккаунты: A / B (без email, токенов или личных данных)
Наблюдение:
Ошибка/ссылка на GitHub issue:
```

## A.7. Post-merge verification after PR #177 — Auth registration race fix (30.11.2026)

| ID | Проверка | Результат | Доказательство |
| --- | --- | --- | --- |
| AUTO-24 | Auth registration/profile-recovery notification race fix: full Quality CI on PR #177 | **PASS** | [Quality CI #46440445690](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46440445690): npm ci, unit, browser, Firebase Rules, Auth, Chat E2E and production build all success |
| AUTO-25 | Fix merged into main | **MERGED** | [PR #177](https://github.com/DoctorStrangeSH/Vortex/pull/177), squash commit `6abd8b3b878ab2a09d3d855e30ce359420a3fbdf` |
| AUTO-26 | Post-merge Quality CI on current main | **PASS** | [#46441090335](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46441090335), SHA `6abd8b3b878ab2a09d3d855e30ce359420a3fbdf`: unit, browser, Firebase Rules, Auth, Chat E2E and build all success |
| AUTO-27 | GitHub Pages build/deploy on same main SHA | **PASS** | [#46441090318](https://github.com/DoctorStrangeSH/Vortex/actions/runs/46441090318): static build, artifact upload and deploy all success |

> AUTO-24–AUTO-27 establish automated regression coverage and post-merge deployment for the Auth fix. They do not replace manual Production smoke, real Firebase Offline → Reconnect acceptance, staging/legacy/security tests, or owner approval. RC-P07–P14 and RC-S01–S09 remain open unless separately observed and recorded.
