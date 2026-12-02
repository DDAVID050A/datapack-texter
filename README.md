# Datapack TextER

**The best tool for editing Minecraft text components — WYSIWYG: what you see is what you get in the game.**

Edit the text components of Minecraft: Java Edition datapacks like a document.

[한국어](#한국어)

![Editing text components of a datapack with Datapack TextER](gif.gif)

▶ [Watch the full video on YouTube](https://youtu.be/ZB28Wy_q8oI)

## How to use

1. Open an `.mcfunction` file or a datapack JSON file. Text components are underlined with dots.
2. **Ctrl+Alt+click** one. It opens in a new window.
3. Write and format the text.
4. Press **Ctrl+S**. Nothing is written to the file before that.
5. To work on several at once, Ctrl+Alt+click another one or press **+** at the top right of the window. Each opens in its own tab.

You can also right-click and choose **Edit Text Component**. Use this for a command whose text is not written yet, such as `tellraw @a ` (with a space at the end).

Bold text in the middle of a sentence becomes:

```json
[{"text":"","bold":false,"italic":false,"underlined":false,"strikethrough":false,"obfuscated":false,"color":"white"},{"text":"abc"},{"text":"de","bold":true},{"text":"fgh"}]
```

The first element turns off formatting that the game adds by itself, such as the italics and the color of item lore.

## Features

- Bold, italic, underline, strikethrough, obfuscated, the 16 named colors, custom colors, gradients and shadow colors (also as gradients)
- Insert Translate, Score, Selector, Keybind, Block, Entity, Storage, Atlas and Player. Double-click one to change it; the list at the top left of the form turns it into another kind. Sprites for Atlas can be chosen from a searchable list, with pictures if this version of Minecraft is installed. A red border means the game has no such sprite. What you write in the forms is completed: commands, selectors, score holders, objectives, tags, NBT paths, IDs of items, entities and dialogs, translation keys and more, from the game's data of your version and from your datapack's own files. No other extension is needed. Score and Entity get a red border when their selector can mean more than one target. A dark red capsule is one that Minecraft refuses, so that the whole file or function is not loaded.
- Item lore is edited as a whole, one line per lore line
- Find and replace with match case, whole word and regular expressions, and pasting without formatting
- The form for click events explains allow_op_features: since 26.3, a command, dialog or custom action on a sign only works when the sign has allow_op_features:true.
- Click and hover events. The text shown on hover is edited the same way, with everything the page can do.
- Fonts, and insertion (text put into the chat box on Shift+click)
- Other properties are kept
- Commands are written on one line, JSON files over several lines

### Where it works

- Commands: `tellraw`, `title`, `bossbar`, `scoreboard`, `team`, item components (`give`, `item`, `clear`, ...), entity and block data (`summon`, `setblock`, `data`, ...), `dialog` and more
- JSON: advancements, loot tables, item modifiers, dialogs, enchantments, recipes, `pack.mcmeta` and more

Command storage, function arguments, NBT path filters and commands inside strings are not detected.

## Settings

| Setting | Description |
|---|---|
| `datapackTexter.language` | The language of the editor: Auto (by default; English, or Korean where VS Code is in Korean), English or 한국어 |
| `datapackTexter.minecraftVersion` | The Minecraft version you are making a datapack for: Auto (by default) or 1.20.5 to 26.3 |
| `datapackTexter.textEditor.openIn` | Open the editor in a new window or beside the text editor |
| `datapackTexter.tabSize` | Spaces for each level of indentation in JSON files, 1 to 16 (4 by default) |
| `datapackTexter.maximizeDelay` | Seconds from when the editor window is created until it is maximized, 0.1 to 1.5 (0.2 by default, Windows only) |
| `datapackTexter.minecraftFolder` | The `.minecraft` folder, for the pictures of sprites (the usual place by default) |
| `datapackTexter.spriteLimit` | How many sprites the list for Atlas shows at once: 1 or more, or -1 for no limit (800 by default) |
| `datapackTexter.showLists` | Whether forms show lists below their fields, as for Score, Keybind and fonts (false by default). Completion while writing works either way |

### Shortcuts

Every shortcut can be changed in the settings. Write it like `Ctrl+Shift+B`, separate several with `|`, or leave it empty for none. Opening with Ctrl+Alt+click is fixed.

| Setting | Action | Default |
|---|---|---|
| `datapackTexter.shortcuts.save` | Save | `Ctrl+S` |
| `datapackTexter.shortcuts.undo` | Undo | `Ctrl+Z` |
| `datapackTexter.shortcuts.redo` | Redo | `Ctrl+Y`, `Ctrl+Shift+Z` |
| `datapackTexter.shortcuts.bold` | Bold | `Ctrl+B` |
| `datapackTexter.shortcuts.italic` | Italic | `Ctrl+I` |
| `datapackTexter.shortcuts.underlined` | Underline | `Ctrl+U` |
| `datapackTexter.shortcuts.strikethrough` | Strikethrough | `Ctrl+Shift+X` |
| `datapackTexter.shortcuts.obfuscated` | Obfuscated | `Ctrl+Shift+O` |
| `datapackTexter.shortcuts.clear` | Clear formatting | `Ctrl+\` |
| `datapackTexter.shortcuts.pastePlain` | Paste without formatting | `Ctrl+Shift+V` |
| `datapackTexter.shortcuts.find` | Find | `Ctrl+F` |
| `datapackTexter.shortcuts.replace` | Find and replace | `Ctrl+H` |
| `datapackTexter.shortcuts.findNext` | Next match, in the find box | `Enter` |
| `datapackTexter.shortcuts.findPrevious` | Previous match, in the find box | `Shift+Enter` |
| `datapackTexter.shortcuts.replaceOne` | Replace one, in the replace box | `Enter` |
| `datapackTexter.shortcuts.replaceAll` | Replace all, in the find and the replace box, as in VS Code | `Ctrl+Alt+Enter` |
| `datapackTexter.shortcuts.closeFind` | Close the find widget | `Escape` |
| `datapackTexter.shortcuts.matchCase` | Match case | `Alt+C` |
| `datapackTexter.shortcuts.wholeWord` | Match whole word | `Alt+W` |
| `datapackTexter.shortcuts.regex` | Use regular expression | `Alt+R` |
| `datapackTexter.shortcuts.preserveCase` | Preserve case | `Alt+P` |
| `datapackTexter.shortcuts.findInSelection` | Find in selection | `Alt+L` |

### Minecraft versions

**Auto** takes the version from `pack_format` in the `pack.mcmeta` around the file. If that cannot be read, is not that of a release, or is older than 1.20.5, the newest version is used. You can choose another version at the top right of the editor or in the settings (`datapackTexter.minecraftVersion`).

- Before 1.21.5, components in items, entities and blocks are strings of JSON, and events are called `clickEvent` and `hoverEvent`. Both are read and written that way.
- Shadow colors need 1.21.4, the click events `show_dialog` and `custom` 1.21.6, Atlas and Player 1.21.9, and their fallback and NBT without coloring 26.1. What a version does not have is marked in red.
- The sprites of Atlas are those of the chosen version.

## Notes

- The editor window is maximized when it opens on Windows. For this, the extension runs a small PowerShell helper while VS Code is open.
- If the cursor is exactly where you Ctrl+Alt+click, click a little beside it or use the right-click menu.
- Data formats come from [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc), command syntax from [mcmeta](https://github.com/misode/mcmeta).

## Acknowledgements

Special thanks to [Spyglass](https://github.com/SpyglassMC/Spyglass) and its documentation for providing essential resources and references that made the development of this extension possible.

The Spyglass project has been an invaluable resource for Minecraft datapack development.

---

This is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.

---

## 한국어

**마인크래프트 텍스트 컴포넌트를 WYSIWYG(보이는 그대로 게임에 나오는) 방식으로 편집하는 최고의 도구.**

Minecraft: Java Edition 데이터팩의 Text Component를 문서처럼 편집합니다.

▶ [전체 영상 보기 (YouTube)](https://youtu.be/ZB28Wy_q8oI)

### 사용 방법

1. `.mcfunction` 파일이나 데이터팩 JSON 파일을 엽니다. 텍스트 컴포넌트에 점선 밑줄이 표시됩니다.
2. **Ctrl+Alt+클릭**하면 새 창에서 열립니다.
3. 글을 쓰고 서식을 지정합니다.
4. **Ctrl+S**를 누릅니다. 그 전에는 파일에 반영되지 않습니다.
5. 여러 개를 함께 다루려면 다른 것을 Ctrl+Alt+클릭하거나 창 오른쪽 위의 **+**를 누릅니다. 각각 별도의 탭으로 열립니다.

우클릭 메뉴의 **텍스트 컴포넌트 편집**으로도 열 수 있습니다. `tellraw @a `(끝에 공백)처럼 아직 내용이 없는 명령어는 이 방법을 쓰세요.

### 기능

- 굵게, 기울임, 밑줄, 취소선, 난독화, 기본 16색, 사용자 지정 색, 그라데이션, 그림자 색(그라데이션 포함)
- Translate, Score, Selector, Keybind, Block, Entity, Storage, Atlas, Player 삽입. 더블클릭하면 수정할 수 있고, 창 왼쪽 위의 목록에서 다른 종류로 바꿀 수 있습니다. Atlas의 스프라이트는 목록에서 검색해 고를 수 있고, 해당 버전의 마인크래프트가 설치되어 있으면 그림도 보입니다. 테두리가 빨간색이면 게임에 없는 스프라이트입니다. 입력 칸은 자동 완성됩니다: 명령어, 선택자, 점수 이름, 스코어보드, 태그, NBT 경로, 아이템·엔티티·대화 상자 ID, 번역 키 등을 해당 버전의 게임 자료와 데이터팩의 파일에서 찾아 보여 줍니다. 다른 확장은 필요하지 않습니다. Score와 Entity는 선택자가 둘 이상을 가리킬 수 있으면 테두리가 빨간색이 됩니다. 진한 빨간색 캡슐은 마인크래프트가 받아들이지 않아 파일이나 함수 전체가 무시되는 것입니다.
- 아이템 lore는 한 줄이 lore 한 줄이 되도록 전체를 한 번에 편집
- 찾기와 바꾸기(대소문자, 단어 단위, 정규식), 서식 없이 붙여넣기
- 클릭 이벤트 창에서 allow_op_features를 설명합니다: 26.3부터 표지판의 명령어·대화 상자·사용자 지정 동작은 표지판에 allow_op_features:true가 있어야 작동합니다.
- 클릭 이벤트와 호버 이벤트. 호버할 때 보이는 글자도 본문과 똑같이 모든 기능으로 편집할 수 있습니다.
- 글꼴(`font`)과 삽입 텍스트(`insertion`, Shift+클릭하면 채팅창에 입력되는 텍스트)
- 다른 속성은 그대로 유지
- 명령어는 한 줄, JSON은 여러 줄로 출력

### 설정

| 설정 | 설명 |
|---|---|
| `datapackTexter.language` | 편집창의 언어: Auto(기본값; 영어, VS Code가 한국어이면 한국어), English, 한국어 |
| `datapackTexter.minecraftVersion` | 데이터팩을 만들 마인크래프트 버전: Auto(기본값) 또는 1.20.5~26.3 |
| `datapackTexter.textEditor.openIn` | 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.tabSize` | JSON 파일의 한 단계 들여쓰기 칸 수, 1~16 (기본값 4) |
| `datapackTexter.maximizeDelay` | 편집 창을 생성하고 최대화하기까지의 시간(초), 0.1~1.5 (기본값 0.2, Windows 전용) |
| `datapackTexter.minecraftFolder` | 스프라이트 그림을 읽을 `.minecraft` 폴더 (비워 두면 기본 위치) |
| `datapackTexter.spriteLimit` | Atlas 목록에 한 번에 표시할 스프라이트 수: 1 이상, -1이면 제한 없음 (기본값 800) |
| `datapackTexter.showLists` | Score, Keybind, 글꼴의 입력 칸 아래에 목록을 표시할지 여부 (기본값 false). 꺼도 입력 중 자동 완성은 작동 |

#### 단축키

모든 단축키를 설정에서 바꿀 수 있습니다. `Ctrl+Shift+B`처럼 쓰고, 여러 개는 `|`로 구분하며, 비워 두면 사용하지 않습니다. Ctrl+Alt+클릭으로 여는 동작은 바꿀 수 없습니다.

| 설정 | 동작 | 기본값 |
|---|---|---|
| `datapackTexter.shortcuts.save` | 저장 | `Ctrl+S` |
| `datapackTexter.shortcuts.undo` | 실행 취소 | `Ctrl+Z` |
| `datapackTexter.shortcuts.redo` | 다시 실행 | `Ctrl+Y`, `Ctrl+Shift+Z` |
| `datapackTexter.shortcuts.bold` | 굵게 | `Ctrl+B` |
| `datapackTexter.shortcuts.italic` | 기울임 | `Ctrl+I` |
| `datapackTexter.shortcuts.underlined` | 밑줄 | `Ctrl+U` |
| `datapackTexter.shortcuts.strikethrough` | 취소선 | `Ctrl+Shift+X` |
| `datapackTexter.shortcuts.obfuscated` | 난독화 | `Ctrl+Shift+O` |
| `datapackTexter.shortcuts.clear` | 서식 지우기 | `Ctrl+\` |
| `datapackTexter.shortcuts.pastePlain` | 서식 없이 붙여넣기 | `Ctrl+Shift+V` |
| `datapackTexter.shortcuts.find` | 찾기 | `Ctrl+F` |
| `datapackTexter.shortcuts.replace` | 찾아 바꾸기 | `Ctrl+H` |
| `datapackTexter.shortcuts.findNext` | 다음 찾기(찾기 칸에서) | `Enter` |
| `datapackTexter.shortcuts.findPrevious` | 이전 찾기(찾기 칸에서) | `Shift+Enter` |
| `datapackTexter.shortcuts.replaceOne` | 하나 바꾸기(바꾸기 칸에서) | `Enter` |
| `datapackTexter.shortcuts.replaceAll` | 모두 바꾸기(VS Code처럼 찾기 칸과 바꾸기 칸에서) | `Ctrl+Alt+Enter` |
| `datapackTexter.shortcuts.closeFind` | 찾기 닫기 | `Escape` |
| `datapackTexter.shortcuts.matchCase` | 대소문자 구분 | `Alt+C` |
| `datapackTexter.shortcuts.wholeWord` | 단어 단위로 | `Alt+W` |
| `datapackTexter.shortcuts.regex` | 정규식 사용 | `Alt+R` |
| `datapackTexter.shortcuts.preserveCase` | 대소문자 보존 | `Alt+P` |
| `datapackTexter.shortcuts.findInSelection` | 선택 영역에서 찾기 | `Alt+L` |

#### 마인크래프트 버전

**Auto**는 파일이 속한 `pack.mcmeta`의 `pack_format`에서 버전을 읽습니다. 읽을 수 없거나, 정식 버전의 값이 아니거나, 1.20.5보다 낮으면 최신 버전을 씁니다. 편집기 오른쪽 위나 설정(`datapackTexter.minecraftVersion`)에서 다른 버전을 고를 수 있습니다.

- 1.21.5 이전에는 아이템, 엔티티, 블록의 컴포넌트가 JSON 문자열이고 이벤트 이름이 `clickEvent`, `hoverEvent`입니다. 그 형식대로 읽고 씁니다.
- 그림자 색은 1.21.4, 클릭 이벤트 `show_dialog`와 `custom`은 1.21.6, Atlas와 Player는 1.21.9, 이들의 대체 텍스트와 NBT 색 없애기는 26.1부터 쓸 수 있습니다. 해당 버전에 없는 것은 빨간색으로 표시됩니다.
- Atlas의 스프라이트는 선택한 버전의 것만 나옵니다.

### 알아둘 점

- Windows에서는 편집 창이 열릴 때 최대화됩니다. 이를 위해 VS Code가 켜져 있는 동안 작은 PowerShell 도우미를 실행합니다.
- 커서가 정확히 클릭할 자리에 있으면 Ctrl+Alt+클릭이 인식되지 않습니다. 조금 옆을 클릭하거나 우클릭 메뉴를 쓰세요.
- 명령어 저장소, 함수 인자, NBT 경로 필터, 문자열 안의 명령어는 감지하지 않습니다.

### 감사의 말

이 확장 프로그램을 개발하는 데 꼭 필요한 자료와 참고 문헌을 제공해 준 [Spyglass](https://github.com/SpyglassMC/Spyglass)와 그 문서에 깊이 감사드립니다.

Spyglass 프로젝트는 마인크래프트 데이터팩 개발에 더없이 소중한 자료입니다.

---

마인크래프트 공식 제품이 아니며 Mojang 및 Microsoft와 관련이 없습니다.
