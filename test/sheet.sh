#!/bin/bash
# sheet.sh OUT.png COLS W H files... : pictures side by side
out=$1; cols=$2; W=$3; H=$4; shift 4
python3 - "$out" "$cols" "$W" "$H" "$@" <<'P'
import sys
from PIL import Image
o,c,W,H=sys.argv[1],*map(int,sys.argv[2:5]); f=sys.argv[5:]
s=Image.new('RGB',(W*c,H*((len(f)+c-1)//c)))
for i,p in enumerate(f): s.paste(Image.open(p).convert('RGB').resize((W,H)),((i%c)*W,(i//c)*H))
s.save(o)
P
