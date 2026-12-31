// Pixel art original de 12x12. Cada fila guarda la mitad izquierda; la derecha es su espejo.
const K = '#141321'
const W = '#FFFFFF'

const sprite = (background, colors, art) => ({ background, colors: { K, W, ...colors }, rows: art.trim().split(/\s+/) })

export const AVATARS = {
  robot: sprite('#2F4A7A', { G: '#C9D3E6', D: '#7C8AA8', E: '#FFD447', R: '#FF5364' },
    '.....R .....D ..GGGG .GGGGG .GKKKK .GKEEK .GKKKK .GGGGG .GGDDD ..GGGG ..D..G .DDDGG'),
  gato: sprite('#3E2F63', { O: '#FF9F45', P: '#FF8FA3' },
    '.OO... .OPO.. .OOOOO OOOOOO OOKKOO OOKKOO OOOOWP OWWWWK OOWWWW .OOOOO ..OOOO .OO.OO'),
  perro: sprite('#2B5B57', { B: '#D79A5B', D: '#8A5530', P: '#FF8FA3' },
    '...... .DDBBB DDDBBB DDDBBB DDKKBB DDKKBW DDBBWW .DBWWK ..BWWK ..BBWP ...BWP ....BB'),
  rana: sprite('#5A3A66', { G: '#55DF91', L: '#C9F7DB' },
    '.GGG.. GWWWG. GWKKGG GWKKGG GGGGGG GGGGGG GKGGGG GGKKKK GLLLLL .GLLLL .GGGGG GG..GG'),
  chef: sprite('#7A2F45', { G: '#C9D3E6', S: '#F0B98D', D: '#C98A5E', R: '#FF5364' },
    '..WWWW .WWWWW .WWWWW ..WWWW ..GGGG ..SSSS ..SKKS ..SSSS ..SSSD ..KKKK ...SRR .WWWWK'),
  alien: sprite('#32326B', { G: '#A6E86B' },
    '...GGG .GGGGG GGGGGG GGGGGG GKKGGG GKKKGG GGKKKG .GGGGG ..GGGG ..GGKK ...GGG ....GG'),
  llama: sprite('#1F5F7A', { C: '#FFF0D2', B: '#D9B98A', R: '#FF5364', Y: '#FFD447' },
    '..C... ..CC.. ..CCCC ..CCCC ..CKCC ..CCCC ...CBB ...CBK ...CCC ...RRR ...YRY ..CCCC'),
  abuela: sprite('#4B4A8A', { H: '#D5D9E8', S: '#F0B98D', R: '#FF5364', P: '#FF8FC7' },
    '....HH ...HHH ..HHHH .HHHHH .HHSSS .HSSSS .HKKKK .HKWKS .HKKKS ..SSSS ..SSRR .PPPPP'),
  abuelo: sprite('#355E3B', { H: '#E8EBF5', S: '#E3A877', D: '#B9794C', B: '#51A7FF' },
    '...SSS ..SSSS .SSSSS .SSSSS HSKKSS HSKKSS HSSSSD HSHHHH .HHHHH ..SSKK ..SSSS .BBBWW'),
  ninja: sprite('#8A6A2F', { N: '#34385C', S: '#F0B98D', R: '#FF5364' },
    '...NNN ..NNNN .NNNNN RRRRRR .NNNNN .NSSSS .NSKKS .NSSSS .NNNNN ..NNNN .NNNNN NNNRNN'),
  astronauta: sprite('#23234D', { G: '#9AA7C4', V: '#2B6CB8', L: '#BFE0FF', R: '#FF5364' },
    '...WWW .WWWWW .WGGGG WWGVVV WGVLVV WGVLVV WGVVVV WWGVVV .WGGGG .WWWWW WWWWRR WWWWWW'),
  reina: sprite('#6B2F6B', { Y: '#FFD447', R: '#FF5364', S: '#C98A5E', H: '#3A2418', D: '#A46A42', P: '#51A7FF' },
    '.Y..Y. .YY.YY .YYYYY .YRYYR ..SSSS .HSSSS .HSKKS .HSSSS .HSSSD .HSSRR ..SSSS .PPPPP'),
}

export const AVATAR_NAMES = {
  robot: 'Robot', gato: 'Gato', perro: 'Perro', rana: 'Rana', chef: 'Chef', alien: 'Alien', llama: 'Llama',
  abuela: 'Abuela', abuelo: 'Abuelo', ninja: 'Ninja', astronauta: 'Astronauta', reina: 'Reina',
}

const medal = (Y, L) => sprite(null, { R: '#FF5364', B: '#51A7FF', Y, L },
  '.RR... .RRR.. ..RRB. ..RRBB ...RRB ...YYY ..YYYY ..YYLY ..YYLL ..YYLY ..YYYY ...YYY')

export const ICONS = {
  heart: sprite(null, { R: '#FF5364' },
    '...... .RRR.. RWRRR. RWRRRR RRRRRR RRRRRR .RRRRR ..RRRR ...RRR ....RR .....R ......'),
  trophy: sprite(null, { Y: '#FFD447', B: '#C98A5E' },
    '..YYYY YYYYYY Y.YWYY Y.YWYY YYYWYY .YYYYY ...YYY ....YY .....Y ....YY ..BBBB ..BBBB'),
  skull: sprite(null, {},
    '..WWWW .WWWWW WWWWWW WWWWWW WKKKWW WKKKWW WWKWWW .WWWWK ..WWWW ..WKWK ..WKWK ......'),
  ghost: sprite(null, { P: '#FF8FA3', S: '#BFE0FF' },
    '...SSS ..SSSS .SSSSS .SSSSS .SKKSS .SKKSS .SSSSS .SPSSK .SSSSS .SSSSS .SSSSS .S..SS'),
  crown: sprite(null, { Y: '#FFD447', R: '#FF5364', B: '#51A7FF' },
    '...... .....Y Y....Y YY..YY YYY.YY YYYYYY YYYYYY YRYYBB YYYYYY YYYYYY ...... ......'),
  medal1: medal('#FFD447', '#FFF3BF'),
  medal2: medal('#C9D3E6', '#FFFFFF'),
  medal3: medal('#D79A5B', '#F6D2AC'),
}
