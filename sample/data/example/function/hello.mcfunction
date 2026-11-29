# Ctrl+Alt+click a text component to edit it
tellraw @a ["",{"text":"abc"},{"text":"de","bold":true},{"text":"fgh"}]

execute as @a run title @s actionbar [{"text":"Hi, ","color":"gray"},{"selector":"@s","color":"aqua"}]
tellraw @a {"text":"Click here","underlined":true,"click_event":{"action":"run_command","command":"/say hi"}}
give @s minecraft:item_frame[minecraft:custom_name=[{"text":"123"}],lore=["one","two"]]
summon minecraft:text_display ~ ~1 ~ {text:{text:"Floating",color:"green"}}
tellraw @s ["",{"text":"abcjfadklfjojp"},{"text":"qjklfda","bold":true},{"text":"jnfp","bold":true,"italic":true},{"text":"oiqm","italic":true},{"text":"foqponqov"}]