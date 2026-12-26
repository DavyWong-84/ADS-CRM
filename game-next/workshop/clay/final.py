# The two pictures for Davy (all sixty; the twelve 厨神 with their abilities) and the files the game will take.
import sys, os
from PIL import Image, ImageDraw, ImageFont
src = open('sheet.py').read().split("if __name__")[0]; sys.argv = ['x', 'fin', '0', '0']; exec(src)
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'; f = lambda n: ImageFont.truetype(F, n)
NAMES = ['阿明', '小芬', '阿强', '丽丽', '福伯', '珍姐', '阿龙', '梁太', '阿杰', '美凤', '钟叔', '苏姨']
GR = ['D 学徒', 'C 帮厨', 'B 师傅', 'A 名厨', 'S 厨神']
GODS = [('火神', '火候「刚刚好」的时间', '长 15%'), ('花仙', '客人多等', '5%'), ('狮王', '一次煮出两份的机会', '+4%'), ('蝶后', '小费', '+10%'),
        ('仙翁', '每天多送体力', '20 点'), ('财神', '所有店每小时收入', '+10%'), ('龙王', '每关最贵的那道菜', '卖价 +10%'), ('算神', '所有店的钱箱多装', '4 小时'),
        ('星君', '「不打烊」奖励', '+20%'), ('凤凰', '每关一次', '煮焦了自动救回'), ('鹤仙', '闯关经验', '+5%'), ('月神', '每周多送燕窝', '1 个')]
INK, NIGHT, PAPER = '#2A1A14', '#1B1535', '#FFF4DC'
def rounded(im, r):
    m = Image.new('L', (im.width * 2, im.height * 2), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width * 2 - 1, im.height * 2 - 1), r * 2, fill=255)
    return m.resize(im.size, Image.LANCZOS)
def tile(i, g, s, r=18):
    c = card(g, s); im = bust(f'fin/{i}-{g}.png').resize((s, s), Image.LANCZOS); c.paste(im, (0, 0), im); return c, rounded(c, r)
out = '../next/out3'; os.makedirs('game', exist_ok=True)
# 1: all sixty, two blocks of six people
S, G, L, T = 190, 8, 74, 64; W = L + 5 * (S + G) + 14
o = Image.new('RGB', (2 * W + 10, T + 6 * (S + G) + 8), NIGHT); q = ImageDraw.Draw(o)
for b in (0, 1):
    for g in range(5): q.rounded_rectangle((b * W + L + g * (S + G) + 26, 14, b * W + L + g * (S + G) + S - 26, 52), 19, fill=BG[g]); q.text((b * W + L + g * (S + G) + S // 2, 33), GR[g], font=f(24), fill=INK, anchor='mm')
    for r in range(6):
        i = b * 6 + r; y = T + r * (S + G); q.text((b * W + L // 2 + 2, y + S // 2), NAMES[i], font=f(28), fill=PAPER, anchor='mm')
        for g in range(5): c, m = tile(i, g, S); o.paste(c, (b * W + L + g * (S + G), y), m)
o.save(f'{out}/公仔员工-60张总图.png'); print(o.size); o.resize((o.width * 3 // 4, o.height * 3 // 4), Image.LANCZOS).save('p1.jpg', quality=92)
# 2: the twelve 厨神
S, G = 330, 16; H = S + 128
o = Image.new('RGB', (4 * (S + G) + G, 3 * (H + G) + G), NIGHT); q = ImageDraw.Draw(o)
for i, (t, a, b) in enumerate(GODS):
    x, y = G + i % 4 * (S + G), G + i // 4 * (H + G); q.rounded_rectangle((x, y, x + S, y + H), 22, fill=PAPER); c, m = tile(i, 4, S, 22); o.paste(c, (x, y), m)
    q.text((x + S // 2, y + S + 27), f'{t} · {NAMES[i]}', font=f(30), fill='#C2261E', anchor='mm', stroke_width=1, stroke_fill='#C2261E')
    q.text((x + S // 2, y + S + 64), a, font=f(24), fill=INK, anchor='mm'); q.text((x + S // 2, y + S + 98), b, font=f(28), fill='#0E7C5A', anchor='mm', stroke_width=1, stroke_fill='#0E7C5A')
o.save(f'{out}/十二位厨神-造型和能力.png'); print(o.size); o.resize((o.width * 3 // 4, o.height * 3 // 4), Image.LANCZOS).save('p2.jpg', quality=92)
# 3: what the game takes, transparent, 256 px
n = 0
for i in range(12):
    for g in range(5): p = f'game/{i}-{g}.webp'; bust(f'fin/{i}-{g}.png').resize((256, 256), Image.LANCZOS).save(p, quality=86, method=6); n += os.path.getsize(p)
print('60 files', n // 1024, 'KB')
