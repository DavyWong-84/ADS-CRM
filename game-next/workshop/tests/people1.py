import re,io
R='game/src/'
def sub(f,a,b,n=1):
    p=R+f; s=open(p,encoding='utf8').read(); assert s.count(a)>=1,(f,a[:60]); s=s.replace(a,b) if n==0 else s.replace(a,b,n); open(p,'w',encoding='utf8').write(s)
sub('upcoming.js',"/debug","/debug") if False else None
p=R+'upcoming.js'; s=open(p,encoding='utf8').read()
s=s.rstrip('\n')+"\n/** The staff under their new names (Ah Beng …), with titles from the street, new colours for the grades and new faces. */\nexport const CREW_SHOWN = shown('crew', false);\n"
open(p,'w',encoding='utf8').write(s)
sub('game/staff.js',"import { LEGEND } from './balance.js';\nimport { t } from '../lang/lang.js';","import { LEGEND } from './balance.js';\nimport { t } from '../lang/lang.js';\nimport { CREW_SHOWN } from '../upcoming.js';")
sub('game/staff.js',"""export const STAFF_NAMES = ['阿明', '小芬', '阿强', '丽丽', '福伯', '珍姐', '阿龙', '梁太', '阿杰', '美凤', '钟叔', '苏姨'];
""","""export const STAFF_NAMES = ['阿明', '小芬', '阿强', '丽丽', '福伯', '珍姐', '阿龙', '梁太', '阿杰', '美凤', '钟叔', '苏姨'];
/** The same twelve under the names they get next (upcoming.js): what the street calls them, and the title of a 师傅 or 名厨. */
export const CREW = [
  { name: () => t('Ah Beng'), street: '火候之王' },
  { name: () => t('Ah Lian'), street: '招客女王' },
  { name: () => t('Ah Keong'), street: '双镬高手' },
  { name: () => t('Kak Ani'), street: '甜嘴女王' },
  { name: () => t('Uncle Lim'), street: '不老厨神' },
  { name: () => t('Aunty Jane'), street: '生意女王' },
  { name: () => t('Ah Boy'), street: '大炒天王' },
  { name: () => t('Mei Ling'), street: '算盘皇后' },
  { name: () => t('Raju'), street: '夜市之王' },
  { name: () => t('Xiao Mei'), street: '救火天后' },
  { name: () => t('Abang Din'), street: '沙爹大师' },
  { name: () => t('Ah Fatt'), street: '大胃王' },
];
const STREET_FROM = 2;
/** What everybody calls him, whatever his grade. */
export const staffName = ({ face }) => (CREW_SHOWN ? CREW[face % CREW.length].name() : STAFF_NAMES[face % STAFF_NAMES.length]);
/** The title he goes by: of the street for a 师傅 and a 名厨, of the gods for a 厨神, none below. */
export const titleOf = ({ grade, face }) => (grade >= LEGEND_FROM ? LEGENDS[face % LEGENDS.length].title : CREW_SHOWN && grade >= STREET_FROM ? CREW[face % CREW.length].street : null);
""")
sub('game/staff.js',"{ title: '鹤仙', key: 'xp'","{ title: CREW_SHOWN ? '虎王' : '鹤仙', key: 'xp'")
sub('game/staff.js',"{ title: '月神', key: 'nest'","{ title: CREW_SHOWN ? '食神' : '月神', key: 'nest'")
sub('ui/staffsheet.js',"{ GRADES, PERKS, MATERIALS, STAFF_NAMES } = rules","{ GRADES, PERKS, MATERIALS } = rules")
sub('ui/staffsheet.js',"""  const plainName = (one) => STAFF_NAMES[one.face % STAFF_NAMES.length];
  const nameOf = (one) => rules.legendOf(one)?.title ?? plainName(one);
  const fullName = (one) => { const legend = rules.legendOf(one); return legend ? `${legend.title} · ${plainName(one)}` : plainName(one); };
""","""  const plainName = (one) => rules.staffName(one);
  const nameOf = (one) => rules.legendOf(one)?.title ?? plainName(one);
  const fullName = (one) => { const title = rules.titleOf(one); return title ? `${title} · ${plainName(one)}` : plainName(one); };
""")
sub('ui/drawsheet.js',"staff.legendOf(one)?.title ?? staff.STAFF_NAMES[one.face % staff.STAFF_NAMES.length]","staff.legendOf(one)?.title ?? staff.staffName(one)")
sub('ui/lifeicons.js',"export const GRADE_COLOURS = ['#E4DED0', '#7FD9AE', '#FFD24A', '#F58A7C', '#F2A100'];","export const GRADE_COLOURS = CREW_SHOWN ? ['#F1EDE4', '#86DBB2', '#8CC0F4', '#B99BEA', '#F2A100'] : ['#E4DED0', '#7FD9AE', '#FFD24A', '#F58A7C', '#F2A100'];")
s=open(R+'ui/lifeicons.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { CREW_SHOWN } from '../upcoming.js';\n"+s[i:]; open(R+'ui/lifeicons.js','w',encoding='utf8').write(s)
sub('lang/th.js',"  '月神': 'เทพจันทรา',\n","""  '月神': 'เทพจันทรา',
  '虎王': 'ราชาพยัคฆ์',
  '食神': 'เทพนักชิม',
  'Ah Beng': 'อาเบ้ง',
  'Ah Lian': 'อาเหลียน',
  'Ah Keong': 'อาเกียง',
  'Kak Ani': 'กะอานี',
  'Uncle Lim': 'ลุงลิม',
  'Aunty Jane': 'ป้าเจน',
  'Ah Boy': 'อาบอย',
  'Mei Ling': 'เหมยหลิง',
  'Raju': 'ราจู',
  'Xiao Mei': 'เสี่ยวเหมย',
  'Abang Din': 'บังดิน',
  'Ah Fatt': 'อาฟัต',
  '火候之王': 'ราชาคุมไฟ',
  '招客女王': 'ราชินีเรียกแขก',
  '双镬高手': 'เซียนสองกระทะ',
  '甜嘴女王': 'ราชินีปากหวาน',
  '不老厨神': 'เทพเชฟไม่แก่',
  '生意女王': 'ราชินีค้าขาย',
  '大炒天王': 'ราชาไฟแรง',
  '算盘皇后': 'ราชินีลูกคิด',
  '夜市之王': 'ราชาตลาดกลางคืน',
  '救火天后': 'ราชินีกู้ไฟ',
  '沙爹大师': 'ปรมาจารย์สะเต๊ะ',
  '大胃王': 'ราชาจอมเขมือบ',
""")
