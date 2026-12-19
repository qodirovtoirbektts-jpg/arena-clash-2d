# Arena Clash

Brauzerda oʻynaladigan kichik 2D jang oʻyini. Uchta qahramon, uchta maydon: botga qarshi yoki doʻstingiz bilan bitta klaviaturada oʻynaysiz.

Oʻynash: https://arena-clash-2d.vercel.app

![Bosh menyu](docs/menyu.png)

## Qahramonlar

| Qahramon | Kimga mos | Maxsus usuli |
| --- | --- | --- |
| Olovli ritsar | Endi boshlaganlarga. Sekin, lekin joni koʻp va zarbasi ogʻir | Olovli hamla: oldinga otilib, yoʻlidagini urib ketadi |
| Soya qotili | Tez oʻynashni yoqtirganlarga. Ikki marta sakraydi, uzoqdan pichoq otadi, joni kam | Soyadan oʻtish: bir zumda raqib orqasiga oʻtadi |
| Muz sehrgari | Masofa saqlab oʻynaydiganlarga. Muz oʻqlari bilan raqibni yaqinlashtirmaydi | Muz portlashi: atrofidagilarni urib, sekinlashtiradi |

Har bir qahramonda 3 tadan qurol bor. Ular `Q` tugmasi bilan almashtiriladi. Masalan, sehrgarning hassasi uzoqdan otadi, shpagasi esa yaqin jang uchun.

![Jang](docs/jang.png)

## Boshqaruv

| | 1-oʻyinchi | 2-oʻyinchi |
| --- | --- | --- |
| Yurish | `A` `D` | `←` `→` |
| Sakrash | `W` | `↑` |
| Platformadan tushish | `S` | `↓` |
| Zarba (3 tagacha ketma-ket) | `J` | `N` |
| Kuchli zarba | `K` | `M` |
| Maxsus usul | `L` | `,` |
| Blok | `U` | `/` |
| Dumalab qochish | `Shift` | `.` |
| Qurolni almashtirish | `Q` | `O` |

`Escape` bosilsa oʻyin pauzaga qoʻyiladi, menyuda `Enter` bosilsa jang boshlanadi.

Blokni raqib urishidan sal oldin bossangiz, zarba qaytadi va raqib bir lahza gangib qoladi.

Telefonda oʻyin gorizontal holatda oʻynaladi: chapda yurish dastagi, oʻngda tugmalar boʻladi.

## Oʻyin haqida bir necha gap

- Jang uch raunddan iborat, ikki raundda yutgan gʻolib boʻladi.
- Botning uch xil qiyinligi bor. "Oson" darajada bot sekin oʻylaydi va tez-tez ikkilanadi. "Qiyin" darajada zarbalarni koʻproq qaytaradi.
- Maydonda vaqti-vaqti bilan bonus chiqadi: yurak (+20 jon) yoki chaqmoq (6 soniya kuchliroq zarba). 12 soniyada olinmasa yoʻqoladi.
- Botga qarshi gʻalaba va magʻlubiyatlar, sozlamalar shu brauzerda saqlanadi.

## Ishga tushirish

Kerak boʻladi: Node.js 18 yoki undan yangi.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # tayyor fayllar dist/ papkasiga yoziladi
```

## Tuzilishi

```
src/
  main.js              oʻyin holatlari, raundlar, zarbalar
  core/                oʻyin sikli, kamera, boshqaruv, ovoz, sozlamalar
  entities/            qahramon, bot, snaryadlar, platformalar va bonus
  render/              qahramonlar, arenalar va effektlarni chizish
  ui/                  menyu, HUD, sensor tugmalar, iconkalar, uslublar
  i18n/uz.js           menyudagi matnlar
```

Rasm va ovoz fayllari yoʻq. Qahramonlar, maydonlar va iconkalar kodda chiziladi (Canvas va SVG). Musiqa va tovushlar esa Web Audio orqali brauzerning oʻzida yasaladi. Musiqada doira ritmi va torli cholgʻu ohangi bor.

## Muallif

Toxa. Oʻyin oʻrganish va portfolio uchun yasalgan.
