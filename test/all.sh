#!/bin/bash
# every regression test, four at a time; each writes build/reg/<name>.txt. test/all.sh ['name|name'], F=another file
cd "$(dirname "$0")/.."; F=${F:-$PWD/build/index.html}; mkdir -p build/reg build/shots
cat > build/reg/list <<L
t1|node test/t1.js $F
framelock|node test/frame.js $F lock
framenolock|node test/frame.js $F nolock
phoneL|node test/phone.js $F 750 342
phoneP|node test/phone.js $F 390 664
pdropL|node test/phonedrop.js $F 750 342
pdropP|node test/phonedrop.js $F 390 664
klock|node test/keydrop.js $F lock
knolock|node test/keydrop.js $F nolock
hybrid|node test/hybrid.js $F
monkey|node test/monkey.js $F
monkeyair|node test/monkey.js $F air
layoutdrop|node test/layoutdrop.js $F
layout|node test/layout.js $F
flowlock|node test/flow.js $F build/shots/fl lock
flownolock|node test/flow.js $F build/shots/fn nolock
flowphone|node test/flow.js $F build/shots/fp phone
lblP|node test/lobbylayout.js $F phone
lblD|node test/lobbylayout.js $F desk
save1|node test/save.js $F fresh there local
save2|node test/save.js $F none nul dead
save3|node test/save.js $F refuse junk noid
walls|node test/walls2.js $F 40
dropmany|node test/dropmany.js $F 4
skill|node test/skill.js $F
endlookD|node test/endlook.js $F build/shots/endD.png 1280 720 desk
endlookP|node test/endlook.js $F build/shots/endP.png 750 342 phone
boot|node test/boot.js $F
back|node test/back.js $F phone
backdesk|node test/back.js $F desk
bootplain|env NOPEOPLE=1 node test/boot.js $F
L
[ -n "$1" ] && grep -E "^($1)\|" build/reg/list > build/reg/list2 || cp build/reg/list build/reg/list2
xargs -a build/reg/list2 -P4 -d '\n' -I{} bash -c 'l="{}"; n="${l%%|*}"; c="${l#*|}"; t=$SECONDS; timeout 400 $c > build/reg/$n.txt 2>&1; echo "exit $? after $((SECONDS-t))s" >> build/reg/$n.txt'
echo done
