#!/bin/bash
# Render akhir landing (tajam). Aman dijalankan ulang: bingkai yang sudah ada dilewati.
# Hasil mentah: scripts/blender/out/tajam-log/, out/landing/tajam{,-loop}, out/persona/tajam{,-loop}, out/landing/take/tajam.
# Sesudah itu: python scripts/blender/grade_film.py
cd "$(dirname "$0")/../.."
X="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
LOG=scripts/blender/out/tajam-log; mkdir -p $LOG
run() { "$X" -b --factory-startup --python "scripts/blender/$1.py" -- --samples 32 --lanjut "${@:3}" > "$LOG/$2.log" 2>&1; echo "$(date +%T) $2 selesai ($?)"; }
F="${UJI:+--frames $UJI}"
for d in desktop mobile; do
  s=$([ $d = desktop ] && echo 84 || echo 100)
  o="--devices $d --scale $s"
  run landing_take "$d-1-take" --bagian kantor,bedah,cta --ke tajam $o ${F:---frames 0-72}
  run landing_scenes "$d-2-pembuka" --anim --bagian pembuka --ke tajam $o ${F:---frames 0-71}
  run persona_scenes "$d-3-persona" --anim --ke tajam $o ${F:---frames 0-216}
  [ -n "$UJI" ] && continue
  run landing_take "$d-4-take-loop" --bagian kantor,bedah,cta --loop --ke tajam $o
  run landing_scenes "$d-5-pembuka-loop" --loop --bagian pembuka --ke tajam-loop $o
  run persona_scenes "$d-6-persona-loop" --loop --persona gamer,kreator,mahasiswa --ke tajam-loop $o
done
