-- UTF-8 Test Program for Aubit 4GL TUI Wide Library
-- Tests various UTF-8 character handling and display

main
    define lv_choice integer
    define lv_rec record
        name char(50),
        city char(50),
        description char(100),
        emoji char(20),
        number integer
    end record
    
    open window w1 at 2,2 with form "testutf8"
        attributes(border, form line 1)
    
    -- Initialize with some UTF-8 test data
    let lv_rec.name = "José García"
    let lv_rec.city = "München"
    let lv_rec.description = "Testing: 日本語 中文 العربية Ελληνικά"
    let lv_rec.emoji = "😀 🎉 ⭐"
    let lv_rec.number = 42
    
    display "UTF-8 Wide Character Test" at 1,25
    display "=======================" at 2,25
    display "" at 3,1
    display "This test exercises UTF-8 character handling in TUI" at 4,1
    display "Try entering various international characters..." at 5,1
    display "" at 6,1
    
    menu "UTF-8 Test Menu"
        command "Display" "Show UTF-8 test strings"
            call display_utf8_samples()
            
        command "Input" "Test UTF-8 input fields"
            display by name lv_rec.*
            input by name lv_rec.*
                without defaults
            display "Input captured: ", lv_rec.name clipped at 15,1
            
        command "Form" "Full form interaction test"
            call test_form_input()
            
        command "Characters" "Display UTF-8 character sets"
            call show_character_sets()
            
        command "Boxes" "Display UTF-8 box drawing"
            call show_box_drawing()
            
        command "Exit" "Exit the program"
            exit menu
    end menu
    
    close window w1
    
end main

function display_utf8_samples()
    define lv_line integer
    define lv_char char(1)
    
    clear screen
    let lv_line = 3
    
    display "UTF-8 Character Samples" at 1,25
    display "=======================" at 2,25
    
    display "Latin Extended: Ñ ñ Ü ü Ö ö Å å Æ æ Ø ø" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Cyrillic: Привет мир (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Greek: Γεια σου κόσμε (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Arabic: مرحبا بالعالم (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Hebrew: שלום עולם (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Chinese: 你好世界 (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Japanese: こんにちは世界 (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Korean: 안녕하세요 세계 (Hello World)" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Symbols: © ® ™ € £ ¥ § ¶ † ‡ • …" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Math: ∀ ∂ ∃ ∅ ∇ ∈ ∉ ∋ ∏ ∑ √ ∞ ∫ ≈ ≠ ≤ ≥" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Arrows: ← → ↑ ↓ ↔ ↕ ⇐ ⇒ ⇑ ⇓" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Emoji: 😀 😃 😄 😁 🎉 🎊 ⭐ 🌟 ❤️ 💚 💙" at lv_line, 1
    let lv_line = lv_line + 1
    
    let lv_line = lv_line + 1
    display "Press any key to continue..." at lv_line, 1
    
    prompt "" for char lv_line
    
end function

function test_form_input()
    define lv_rec record
        name char(50),
        city char(50),
        description char(100),
        emoji char(20),
        number integer
    end record
    define lv_char char(1)
    
    let lv_rec.name = "François Müller"
    let lv_rec.city = "München, Deutschland"
    let lv_rec.description = "Test with 日本語 (Japanese) and Ελληνικά (Greek) characters in description field"
    let lv_rec.emoji = "😀 🎉 ⭐ ❤️"
    let lv_rec.number = 12345
    
    display by name lv_rec.*
    
    input by name lv_rec.*
        without defaults
    
    clear screen
    display "Data captured successfully!" at 3,1
    display "==========================" at 4,1
    display "" at 5,1
    display "Name: ", lv_rec.name clipped at 6,1
    display "City: ", lv_rec.city clipped at 7,1
    display "Description: ", lv_rec.description clipped at 8,1
    display "Emoji: ", lv_rec.emoji clipped at 9,1
    display "Number: ", lv_rec.number using "<<<<<" at 10,1
    display "" at 11,1
    
    prompt "Press Enter to continue..." for char lv_char
    
end function

function show_character_sets()
    define lv_line integer
    define lv_char char(1)
    
    clear screen
    let lv_line = 3
    
    display "Extended ASCII and UTF-8 Characters" at 1,20
    display "===================================" at 2,20
    
    display "Box Drawing: ─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ═ ║ ╔ ╗ ╚ ╝" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Block Elements: █ ▓ ▒ ░ ▀ ▄ ▌ ▐ ■ □ ▪ ▫" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Currency: $ € £ ¥ ¢ ₹ ₽ ₩ ₪ ₨ ฿ ₦" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Fractions: ½ ⅓ ⅔ ¼ ¾ ⅕ ⅖ ⅗ ⅘ ⅙ ⅚ ⅛ ⅜ ⅝ ⅞" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Superscript: ⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ ⁺ ⁻ ⁼ ⁽ ⁾ ⁿ" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Subscript: ₀ ₁ ₂ ₃ ₄ ₅ ₆ ₇ ₈ ₉ ₊ ₋ ₌ ₍ ₎" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Diacritics: À Á Â Ã Ä Å Æ Ç È É Ê Ë Ì Í Î Ï" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "More diacritics: Ñ Ò Ó Ô Õ Ö Ø Ù Ú Û Ü Ý Þ ß" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "Lowercase: à á â ã ä å æ ç è é ê ë ì í î ï" at lv_line, 1
    let lv_line = lv_line + 1
    
    display "More lowercase: ñ ò ó ô õ ö ø ù ú û ü ý þ ÿ" at lv_line, 1
    let lv_line = lv_line + 1
    
    let lv_line = lv_line + 1
    display "Press any key to continue..." at lv_line, 1
    
    prompt "" for char lv_char
    
end function

function show_box_drawing()
    define lv_line integer
    define lv_char char(1)
    
    clear screen
    let lv_line = 3
    
    display "UTF-8 Box Drawing Characters" at 1,25
    display "============================" at 2,25
    
    -- Draw a box using UTF-8 box drawing characters
    display "┌─────────────────────────────────────┐" at lv_line, 20
    let lv_line = lv_line + 1
    display "│  Single Line Box with UTF-8        │" at lv_line, 20
    let lv_line = lv_line + 1
    display "│  Characters: ─ │ ┌ ┐ └ ┘           │" at lv_line, 20
    let lv_line = lv_line + 1
    display "└─────────────────────────────────────┘" at lv_line, 20
    let lv_line = lv_line + 2
    
    display "╔═════════════════════════════════════╗" at lv_line, 20
    let lv_line = lv_line + 1
    display "║  Double Line Box with UTF-8         ║" at lv_line, 20
    let lv_line = lv_line + 1
    display "║  Characters: ═ ║ ╔ ╗ ╚ ╝           ║" at lv_line, 20
    let lv_line = lv_line + 1
    display "╚═════════════════════════════════════╝" at lv_line, 20
    let lv_line = lv_line + 2
    
    display "┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓" at lv_line, 20
    let lv_line = lv_line + 1
    display "┃  Heavy Line Box with UTF-8          ┃" at lv_line, 20
    let lv_line = lv_line + 1
    display "┃  Characters: ━ ┃ ┏ ┓ ┗ ┛           ┃" at lv_line, 20
    let lv_line = lv_line + 1
    display "┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛" at lv_line, 20
    let lv_line = lv_line + 2
    
    let lv_line = lv_line + 1
    display "Press any key to continue..." at lv_line, 1
    
    prompt "" for char lv_line
    
end function
