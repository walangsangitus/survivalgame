# AFTERSTORM: The Last Signal

A top-down survival game made for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200). Gather wood, stone, fiber, and food; craft a torch and spear; build a campfire, storage, workbench, lamp, and radio; survive the night; repair the radio and call for evacuation.

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/walangsangitus/survivalgame/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/walangsangitus/survivalgame/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

## Cara menjalankan

Buka terminal di folder root repo, lalu jalankan:

```powershell
npx.cmd --yes http-server@14.1.1 .\game -a 127.0.0.1 -p 8081 -c-1
```

Buka http://127.0.0.1:8081/ di browser. Gerakkan dengan WASD, spasi/Enter/E untuk aksi, C untuk craft, 1–4 untuk pilih slot hotbar, T untuk tutorial.

## Kontrol

- WASD / panah: gerak
- Shift: sprint
- Spasi / Enter / E: aksi (kumpulkan, pasang bangunan, gunakan objek)
- C: craft item terpilih
- 1–4: pilih slot hotbar
- T: buka/tutup tutorial
- R: main ulang setelah menang/kalah

## Tujuan

Kumpulkan 5 komponen, perbaiki radio navigasi di tengah dunia, nyalakan radio, dan tunggu evakuasi. Menang saat terevakuasi.
