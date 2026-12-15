# motion-forge

## Быстрая установка: промт для агента

Скопируйте этот текст в свой ИИ-агент (Claude Code, Codex, Gemini CLI, Antigravity, Cursor и любой другой, который
умеет запускать команды):

```text
Установи навык motion-forge с GitHub: https://github.com/Mugetsu-c/motion-forge
1. Проверь, что есть git, Python 3.9+, Node.js 18+ и ffmpeg. Если чего-то нет, покажи команду установки для моей ОС и подожди моего «да».
2. Склонируй репозиторий во временную папку и запусти установщик: на Linux и macOS ./install.sh, на Windows powershell -ExecutionPolicy Bypass -File .\install.ps1
3. Запусти python3 ~/.agents/skills/motion-forge/scripts/mf.py doctor (на Windows py вместо python3) и покажи, чего не хватает. Дополнительные компоненты ставь через doctor --fix только после моего согласия.
4. Покажи список стилей: mf.py styles list. Скажи, как вызвать навык в этом агенте.
```

После установки просто попросите: «Сделай моушн-ролик про то, как работает RAG» или «… в стиле Чертёж».

**Навык для ИИ-агентов, который делает моушн-ролики по одной фразе.** Скажите агенту «сделай ролик про то, как
нейросеть читает текст», и он сам напишет текст, озвучит его, выберет стиль, найдёт бесплатные фото и 3D, соберёт
анимацию, сведёт звук и проверит результат. На выходе вертикальное видео 1080×1920, 30 кадров/с, громкость −14 LUFS.

Работает в **Claude Code, Codex, Gemini CLI, Antigravity, Cursor** и в любом агенте, который читает `SKILL.md`
(открытый стандарт [Agent Skills](https://agentskills.io)) и умеет запускать команды. Linux, macOS и Windows.

*English summary is [below](#in-english).*

## Стили

У каждого стиля есть id, английское и русское имя. Вызывать можно любым из них: «в стиле Чертёж»,
«style: Blueprint», `--style blueprint`. Если стиль не назван, агент подберёт его по теме сам.

| | | |
|:---:|:---:|:---:|
| <img src="styles/product-breakdown/preview.jpg" width="200" alt="Product Breakdown"><br>**Product Breakdown**<br>Брейкдаун продукта · `product-breakdown`<br><sub>фото с телефона превращается в рекламный кадр: плашки, рамки, промпт, веер вариантов, до/после</sub> | <img src="styles/sky-parallax/preview.jpg" width="200" alt="Sky Parallax"><br>**Sky Parallax**<br>Небесный параллакс · `sky-parallax`<br><sub>3D-предметы в нарисованном небе, колонны, приём «выключаю движение», кнопка с кодовым словом</sub> | <img src="styles/archive-collage/preview.jpg" width="200" alt="Archive Collage"><br>**Archive Collage**<br>Архив · `archive-collage`<br><sub>ризограф-коллаж из реальных фото предметов, рваная бумага, машинка, красный маркер</sub> |
| <img src="styles/glass-lab/preview.jpg" width="200" alt="Glass Lab"><br>**Glass Lab**<br>Стеклянная лаборатория · `glass-lab`<br><sub>процедурное стекло и свет в тёмной студии, перевод фокуса, облако частиц</sub> | <img src="styles/manifesto/preview.jpg" width="200" alt="Manifesto"><br>**Manifesto**<br>Манифест · `manifesto`<br><sub>только типографика на швейцарской сетке, слово во всю ширину, сигнальный оранжевый</sub> | <img src="styles/blueprint/preview.jpg" width="200" alt="Blueprint"><br>**Blueprint**<br>Чертёж · `blueprint`<br><sub>схема на синьке: линии рисуются, когда голос называет часть, импульсы по графу</sub> |

Полные демо-ролики со звуком лежат в `styles/<id>/demo.mp4`:
[product-breakdown](styles/product-breakdown/demo.mp4) · [sky-parallax](styles/sky-parallax/demo.mp4) ·
[archive-collage](styles/archive-collage/demo.mp4) · [glass-lab](styles/glass-lab/demo.mp4) ·
[manifesto](styles/manifesto/demo.mp4) · [blueprint](styles/blueprint/demo.mp4).

| Как попросить | Что произойдёт |
|---|---|
| «Сделай ролик про RAG» | стиль выбирается автоматически по теме, цели и настроению (`mf.py styles pick` покажет почему) |
| «Сделай ролик про агентов **в стиле Чертёж**» | стиль Blueprint: имя в тексте распознаётся само |
| «В стиле Manifesto, но с рваной бумагой из Архива» | `--style manifesto --borrow archive-collage:torn-paper` |
| «Как в прошлый раз» | тот же стиль, новая вариация |
| «Покажи стили» | `mf.py styles list`: id, имена, синонимы, описание |
| «Создай стиль по этому видео» / «сохрани как мой стиль» | новый стиль в `~/.motion-forge/styles/`, он переживает обновления |

Стиль задаёт палитру, шрифты, текстуру и 1–2 фирменных хода. Остальное (эффекты из пула, параметры, вариант каждой
сцены) выбирается заново для каждого ролика: `mf.py vary` следит, чтобы новый ролик совпадал с тремя последними того
же стиля меньше чем на 60 %. Поэтому ролики одного стиля похожи по подаче, но не копируют друг друга.

## Установка

Нужны Python 3.9+, Node.js 18+ и ffmpeg. Остальное (Chromium без окна для рендера, бесплатный голос Piper, распознавание
речи, вырезание фона) поставит `doctor --fix` после вашего согласия.

**Linux и macOS**
```bash
git clone https://github.com/Mugetsu-c/motion-forge.git
cd motion-forge && ./install.sh
```

**Windows (PowerShell)**
```powershell
git clone https://github.com/Mugetsu-c/motion-forge.git
cd motion-forge; powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Установщик кладёт навык в `~/.agents/skills/motion-forge` (эту папку читают Codex, Gemini CLI и Antigravity CLI) и
делает ссылки для остальных агентов, которые найдёт на компьютере. Затем ставит пакеты движка и запускает проверку
`doctor`. Если чего-то не хватает, `doctor` напечатает команду установки для вашей системы.

| Агент | Где навык | Как вызвать |
|---|---|---|
| Claude Code | `~/.claude/skills/motion-forge` | «сделай моушн-ролик про …» или `/motion-forge` |
| Codex (CLI, IDE, приложение) | `~/.agents/skills/motion-forge` | «use motion-forge to make a video about …» |
| Gemini CLI | `~/.agents/skills/motion-forge` | «сделай ролик про …», проверка: `/skills list` |
| Antigravity | `~/.agents/skills` и `~/.gemini/config/skills` | «сделай ролик про …» |
| Cursor | `~/.cursor/skills/motion-forge` | «сделай ролик про …» |
| Другой агент | укажите ему путь к `SKILL.md` | «прочитай SKILL.md и сделай ролик про …» |

Особенности каждого агента описаны в [`references/agents/`](references/agents/). Агентам в песочнице (Codex, некоторые
режимы Gemini) нельзя запускать браузер. Для них один раз запустите в обычном терминале
`node ~/.agents/skills/motion-forge/engine/render.mjs serve <папка проекта>`, и рендер пойдёт через очередь.

Установка в один проект: `./install.sh --project <папка>`. Для автора навыка: `./install.sh --link` ставит ссылку
на рабочую копию вместо копирования.

## Голос
По умолчанию используется бесплатный офлайн-голос Piper (русские голоса Denis и Dmitri). Чтобы говорить голосом
ElevenLabs (в том числе своим клоном), подключите в агенте MCP-сервер ElevenLabs или задайте `ELEVENLABS_API_KEY` и
`voice.elevenlabs_voice_id` в `~/.motion-forge/config.json`. Можно дать и свою запись. Тайминги слов считает
faster-whisper локально и бесплатно.

## Бесплатные источники
Фото и аудио: Openverse и Wikimedia Commons (без ключа). Фото и видео: Pexels и Pixabay (бесплатный ключ). HDRI,
текстуры и 3D-модели: Poly Haven (CC0). Лицензии и авторы записываются в `assets/credits.json` каждого ролика.
Вырезание фона: rembg с моделью BiRefNet (MIT).

## Как устроено

```
SKILL.md          инструкция для агента (маршрутизатор, ~100 строк)
modes/            подразделы: build, voice, assets, style-author, review
references/       правила движения, заметки для каждого агента
scripts/mf.py     CLI без сторонних зависимостей: doctor, new, styles, effects, vary, voice, words, assets,
                  cutout, sfx, mix, render, check, record
engine/           рендер кадр в кадр (Chromium без окна + Three.js), 18 шрифтов с кириллицей, шаблон страницы
effects/          ~90 эффектов: описание (md) + рабочий код (js)
styles/           библиотека стилей: style.json, style.md, demo.mp4, preview.jpg
```

Агент принимает творческие решения, а CLI делает всё повторяемое одинаково каждый раз. Страница ролика — чистая
функция от времени, поэтому любой кадр рендерится одинаково, и кадры можно считать параллельно.

## Свои стили
`mf.py styles new my-style --from manifesto` создаёт копию для правки в `~/.motion-forge/styles/`.
`mf.py styles validate my-style` проверяет её, в том числе что имя и синонимы не заняты другим стилем.
Автор библиотеки добавляет стиль в общий набор командой `mf.py styles promote <id>`.
Подробно: [`modes/style-author/REFERENCE.md`](modes/style-author/REFERENCE.md).

## Лицензия
Код — MIT. Шрифты — SIL OFL 1.1. Фото в демо-ролике Archive Collage — CC BY / CC BY-SA, авторы и лицензии перечислены в [CREDITS.md](CREDITS.md).

---

## In English

**motion-forge** is an Agent Skill that turns one sentence into a finished vertical motion-design video
(1080×1920, 30 fps, −14 LUFS): script, voice-over (free Piper voice built in, ElevenLabs optional), style choice,
free stock photos/3D/HDRI, background removal, frame-exact rendering in headless Chromium with Three.js, sound mix
and automatic checks. It works in Claude Code, Codex, Gemini CLI, Antigravity, Cursor and any agent that reads
`SKILL.md`, on Linux, macOS and Windows.

**Styles** (call by id, English or Russian name): Product Breakdown, Sky Parallax, Archive Collage, Glass Lab,
Manifesto, Blueprint. With no style named, the skill picks one from the topic. Each film re-draws effects, knobs and
scene variants, so films of one style share a manner without being copies.

**Install with a prompt** (paste into your agent):

```text
Install the motion-forge skill from https://github.com/Mugetsu-c/motion-forge: check git, Python 3.9+, Node.js 18+ and ffmpeg (show install commands and wait for my OK if any is missing); clone it to a temp folder and run ./install.sh (Windows: powershell -ExecutionPolicy Bypass -File .\install.ps1); run python3 ~/.agents/skills/motion-forge/scripts/mf.py doctor and show what is missing (install extras with doctor --fix only after my OK); list the styles with mf.py styles list and tell me how to call the skill here.
```

**Manual install:** `git clone https://github.com/Mugetsu-c/motion-forge.git && cd motion-forge && ./install.sh`
(Windows: `.\install.ps1`). Then ask your agent: "make a motion video about …".
Scripts and narration are Russian by default; set `language` in `~/.motion-forge/config.json`.
