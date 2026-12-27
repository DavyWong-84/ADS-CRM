# The two pictures for Davy (all sixty; the twelve 厨神 with their abilities) and the files the game will take.
import sys, os
from PIL import Image, ImageDraw, ImageFont
src = open('sheet.py').read().split("if __name__")[0]; sys.argv = ['x', 'fin2', '0', '0']; exec(src)
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'; f = lambda n: ImageFont.truetype(F, n)
NAMES = ['阿明', '阿May', '阿强', 'Kak Ani', '老林', '莲姐', '阿Boy', '美玲', 'Raju', '小美', 'Abang Din', '肥荣']
NICK = ['摸鱼阿明', '甜嘴阿May', '炒王阿强', '糕点Kak Ani', '咖啡老林', '八卦莲姐', '闪电阿Boy', '算钱美玲', '拉茶王子Raju', '金牌小美', '沙爹阿Bang', '大胃肥荣']
GR = ['D 学徒', 'C 帮厨', 'B 师傅', 'A 名厨', 'S 厨神']
GODS = [('火神', '火候「刚刚好」的时间', '长 15%'), ('花仙', '客人多等', '5%'), ('狮王', '一次煮出两份的机会', '+4%'), ('蝶后', '小费', '+10%'),
        ('仙翁', '每天多送体力', '20 点'), ('财神', '所有店每小时收入', '+10%'), ('龙王', '每关最贵的那道菜', '卖价 +10%'), ('算神', '所有店的钱箱多装', '4 小时'),
        ('星君', '「不打烊」奖励', '+20%'), ('凤凰', '每关一次', '煮焦了自动救回'), ('虎王', '闯关经验', '+5%'), ('食神', '每周多送燕窝', '1 个')]
INK, NIGHT, PAPER = '#2A1A14', '#1B1535', '#FFF4DC'
def rounded(im, r):
    m = Image.new('L', (im.width * 2, im.height * 2), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width * 2 - 1, im.height * 2 - 1), r * 2, fill=255)
    return m.resize(im.size, Image.LANCZOS)
def tile(i, g, s, r=18):
    c = card(g, s); im = bust(f'fin2/{i}-{g}.png').resize((s, s), Image.LANCZOS); c.paste(im, (0, 0), im); return c, rounded(c, r)
out = '../next/out3'; os.makedirs('game2', exist_ok=True)
# 1: all twelve, five grades, small name under D and C, nickname under B and A, title under S; the colours on top
S, G, T, C = 170, 10, 118, 30; L = 14; H = S + C + G
o = Image.new('RGB', (2 * (L + 5 * (S + G)) + 26, T + 6 * H + 12), NIGHT); q = ImageDraw.Draw(o); W = L + 5 * (S + G) + 12
for b in (0, 1):
    for g in range(5):
        x = b * W + L + g * (S + G); q.rounded_rectangle((x, 16, x + S, 62), 14, fill=BG[g]); q.text((x + S // 2, 39), GR[g], font=f(24), fill=INK, anchor='mm')
        q.text((x + S // 2, 88), ['白', '绿', '蓝', '紫', '金'][g], font=f(22), fill=BG[g], anchor='mm')
    for r in range(6):
        i = b * 6 + r; y = T + r * H
        for g in range(5):
            x = b * W + L + g * (S + G); c, m = tile(i, g, S, 14); o.paste(c, (x, y), m)
            word = NAMES[i] if g < 2 else NICK[i] if g < 4 else f'{GODS[i][0]} · {NAMES[i]}'; size = 21
            while f(size).getlength(word) > S - 2: size -= 1
            q.text((x + S // 2, y + S + 14), word, font=f(size), fill='#FFD25A' if g == 4 else PAPER, anchor='mm')
o.save(f'{out}/新员工-12位-名字和颜色.png'); print(o.size)
# 2: the twelve 厨神, their gifts; the three new ones marked
S, G = 330, 16; H = S + 128
o = Image.new('RGB', (4 * (S + G) + G, 3 * (H + G) + G), NIGHT); q = ImageDraw.Draw(o)
for i, (t, a, b) in enumerate(GODS):
    x, y = G + i % 4 * (S + G), G + i // 4 * (H + G); q.rounded_rectangle((x, y, x + S, y + H), 22, fill=PAPER); c, m = tile(i, 4, S, 22); o.paste(c, (x, y), m)
    if i in (3, 10, 11): q.rounded_rectangle((x + 10, y + 10, x + 86, y + 46), 12, fill='#1FA67A'); q.text((x + 48, y + 28), '新画', font=f(24), fill='#FFFFFF', anchor='mm')
    q.text((x + S // 2, y + S + 27), f'{t} · {NAMES[i]}', font=f(30), fill='#A86400', anchor='mm', stroke_width=1, stroke_fill='#A86400')
    q.text((x + S // 2, y + S + 64), a, font=f(24), fill=INK, anchor='mm'); q.text((x + S // 2, y + S + 98), b, font=f(28), fill='#0E7C5A', anchor='mm', stroke_width=1, stroke_fill='#0E7C5A')
o.save(f'{out}/新厨神-12位-造型和能力.png'); print(o.size)
# 3: what the game takes, transparent, 256 px
n = 0
for i in range(12):
    for g in range(5): p = f'game2/{i}-{g}.webp'; bust(f'fin2/{i}-{g}.png').resize((256, 256), Image.LANCZOS).save(p, quality=86, method=6); n += os.path.getsize(p)
print('60 files', n // 1024, 'KB')
