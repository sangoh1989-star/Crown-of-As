# 채식 필사본 장식을 SVG로 그린다: 덩굴 모서리 틀 · 새김 틀 · 문양 아이콘
import math,os,random
O='new/assets/folio/';random.seed(7)
INK='#4b3018';RED='#84301f';BLUE='#3d5663';GRN='#5f6843';GOLD='#ab7f36'
f=lambda v:f'{v:.1f}'
def spiral(cx,cy,r0,a0,turns,sgn,k=.13):
    n=int(46*turns);P=[]
    for i in range(n+1):
        t=i/n;a=a0+sgn*t*turns*2*math.pi;r=r0*math.exp(-k*2*math.pi*turns*t*.95);P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return P
def path(P): 
    d=f'M{f(P[0][0])} {f(P[0][1])}'
    for i in range(1,len(P)-1):
        mx=(P[i][0]+P[i+1][0])/2;my=(P[i][1]+P[i+1][1])/2;d+=f'Q{f(P[i][0])} {f(P[i][1])} {f(mx)} {f(my)}'
    return d
def leaf(x,y,ang,s,c,dark):
    # 세 갈래 담쟁이 잎: 갈래마다 밝은 면·어두운 면, 가운데 잎맥
    d=math.degrees(ang)
    return (f'<g transform="translate({f(x)} {f(y)}) rotate({f(d)}) scale({s:.2f})"><path d="M0 0C2-2 3-4 2-7 4-9 7-9 9-7 9-6 9-5 8-4 11-5 14-3 17 0 14 3 11 5 8 4 9 5 9 6 9 7 7 9 4 9 2 7 3 4 2 2 0 0z" fill="{c}" stroke="{INK}" stroke-width=".7" stroke-linejoin="round"/>'
     f'<path d="M0 0C2 2 3 4 2 7 4 9 7 9 9 7 9 6 9 5 8 4 11 5 14 3 17 0z" fill="{dark}" opacity=".55"/><path d="M0 0H13M3-1 6-5M3 1 6 5" stroke="#f2dfb4" stroke-width=".6" fill="none" opacity=".75"/></g>')
DK={RED:'#4e130d',BLUE:'#152b3a',GRN:'#2a3519',GOLD:'#74501a'}
def berry(x,y,r): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{GOLD}" stroke="{INK}" stroke-width=".6"/><circle cx="{f(x-r*.3)}" cy="{f(y-r*.3)}" r="{r*.32:.1f}" fill="#f6dc9a"/>'
def arm():
    # 위쪽 가장자리를 따라 뻗는 덩굴 한 줄기 (모서리 → 오른쪽)
    s='';st=[];lv='';
    base=[(16+i*4,16+5.5*math.sin(i*.33)*(1-i/52)) for i in range(47)]
    st.append((path(base),2.1))
    cols=[BLUE,RED,GRN,GOLD]
    for k,(cx,r,sg) in enumerate([(52,19,1),(96,15,1),(134,11,1),(165,7.5,1)]):
        cy=16+r+3;sp=spiral(cx,cy,r,-math.pi/2,1.65,sg);st.append((path(sp),1.5-.16*k))
        e=sp[-1];lv+=berry(e[0],e[1],3.1-.45*k)
        for j,fr in enumerate((.10,.23,.36,.50,.64)):
            i=int(len(sp)*fr);x,y=sp[i];x2,y2=sp[i+1];a=math.atan2(y2-y,x2-x)-sg*1.0
            lv+=leaf(x,y,a,(.62-.075*k)*(1-.35*fr),cols[(j+k)%4],DK[cols[(j+k)%4]])
    for i,(x,y) in enumerate(base[3:-2:5]):
        a=-math.pi/2+.55+(i%2)*.2;c=cols[(i+1)%4]
        if y>8: lv+=leaf(x,y,a,.40-.012*i,c,DK[c])
    lx,ly=base[-1];lv+=leaf(lx,ly,0,.5,RED,DK[RED])+berry(lx+12,ly,1.8)
    s=''.join(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+1.1:.1f}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#7d6a34" stroke-width="{w*.55:.1f}" stroke-linecap="round"/>' for d,w in st)
    return s+lv
def boss():  # 모서리 네잎 꽃
    p=''.join(f'<g transform="rotate({a} 17 17)"><path d="M17 17C12 11 12 6 17 2 22 6 22 11 17 17z" fill="{RED if a%180 else BLUE}" stroke="{INK}" stroke-width=".8"/><path d="M17 15V6" stroke="#f0d9a4" stroke-width=".7"/></g>' for a in (0,90,180,270))
    return p+berry(17,17,3.6)
A=arm();corner=f'<g>{A}</g><g transform="matrix(0 1 1 0 0 0)">{A}</g>{boss()}'
def page(rule=INK):
    c='<defs><g id="arm">'+A+'</g><g id="c"><use href="#arm"/><use href="#arm" transform="matrix(0 1 1 0 0 0)"/>'+boss()+'</g></defs>'+''.join(f'<use href="#c" transform="{t}"/>' for t in ('scale(1)','translate(600 0) scale(-1 1)','translate(0 600) scale(1 -1)','translate(600 600) scale(-1 -1)'))
    r=f'<path d="M212 10H388M212 590H388M10 212V388M590 212V388" stroke="{rule}" stroke-width="1.6"/><path d="M212 15H388M212 585H388M15 212V388M585 212V388" stroke="{GOLD}" stroke-width="2.6"/><path d="M212 19H388M212 581H388M19 212V388M581 212V388" stroke="{RED}" stroke-width="1"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">{r}{c}</svg>'
open(O+'vine.svg','w').write(page())
# 어두운 판의 금선 새김 틀 (전투 단추·상태 칸)
def gilt(line,hi,fill,name,extra=''):
    k=(f'<path d="M3 34V3H34" fill="none" stroke="{line}" stroke-width="1.5"/><path d="M8 40V18C8 12 12 8 18 8H40" fill="none" stroke="{line}" stroke-width=".9"/>'
       f'<path d="M8 8C14 8 18 11 19 16 20 11 24 9 28 11 25 13 23 16 24 19 19 18 16 20 14 24 10 20 9 15 8 8z" fill="{line}" opacity=".9"/><path d="M9 9 21 17M9 9 15 21" stroke="{hi}" stroke-width=".7"/><circle cx="29" cy="14" r="1.6" fill="{hi}"/><circle cx="14" cy="29" r="1.6" fill="{hi}"/>')
    c=''.join(f'<g transform="{t}">{k}</g>' for t in ('','translate(120 0) scale(-1 1)','translate(0 120) scale(1 -1)','translate(120 120) scale(-1 -1)'))
    r=f'<path d="M33 3H87M33 117H87M3 33V87M117 33V87" stroke="{line}" stroke-width="1.5"/><path d="M39 8H81M39 112H81M8 39V81M112 39V81" stroke="{line}" stroke-width=".9"/>'
    open(O+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">{fill}{r}{c}{extra}</svg>')
G='<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{0}"/><stop offset="1" stop-color="{1}"/></linearGradient></defs><path d="M2 2H118V118H2z" fill="url(#g)"/>'
gilt('#a37a3c','#e6c684',G.format('#2a1b12','#140c08'),'gilt.svg')
gilt('#d2a24e','#ffe5a6',G.format('#561a16','#260a09'),'gilt_red.svg')
gilt('#6d4a26','#94682f','','inkbox.svg')
# 가는 펜 선 상자(종이 위 카드)
def pen(name,c1,c2):
    k=f'<path d="M4 26V4H26" fill="none" stroke="{c1}" stroke-width="1.1"/><path d="M8 30V14Q14 14 14 8H30" fill="none" stroke="{c1}" stroke-width=".7"/><circle cx="8" cy="8" r="2" fill="{c2}"/>'
    c=''.join(f'<g transform="{t}">{k}</g>' for t in ('','translate(90 0) scale(-1 1)','translate(0 90) scale(1 -1)','translate(90 90) scale(-1 -1)'))
    open(O+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90" width="90" height="90"><path d="M4 4H86V86H4z" fill="#fff6dc" fill-opacity=".34"/><path d="M25 4H65M25 86H65M4 25V65M86 25V65" stroke="{c1}" stroke-width="1.1"/><path d="M29 8H61M29 82H61M8 29V61M82 29V61" stroke="{c1}" stroke-width=".7"/>{c}</svg>')
pen('pen.svg','#7d5a34',RED)
# 표제 밑 펜 장식
def flour(w,c,c2): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 24" width="{w*2}" height="48"><g fill="none" stroke="{c}" stroke-width="1.1" stroke-linecap="round"><path d="M{w/2-14} 12C{w/2-40} 2 {w/2-58} 22 {w/2-84} 12 {w/2-96} 8 {w/2-92} 3 {w/2-86} 6"/><path d="M{w/2+14} 12C{w/2+40} 22 {w/2+58} 2 {w/2+84} 12 {w/2+96} 16 {w/2+92} 21 {w/2+86} 18"/><path d="M{w/2-90} 12H6M{w/2+90} 12H{w-6}" stroke-width=".8"/></g><path d="M{w/2} 3 {w/2+8} 12 {w/2} 21 {w/2-8} 12z" fill="{c2}" stroke="{c}" stroke-width=".8"/><path d="M{w/2} 7 {w/2+4} 12 {w/2} 17 {w/2-4} 12z" fill="{c}"/><circle cx="6" cy="12" r="2" fill="{c2}"/><circle cx="{w-6}" cy="12" r="2" fill="{c2}"/></svg>'
open(O+'flourish_gold.svg','w').write(flour(420,'#b48a48','#7a2016'));open(O+'flourish_ink.svg','w').write(flour(420,'#6d4a26','#8c2b1f'))
# 새김 문양 아이콘: 굵은 윤곽 + 가는 해칭
def icon(name,body,hatch=''):
    for suf,(ln,fl,ht) in {'':('#dcb877','#3a2616','#a37a3c'),'_on':('#ffe9b4','#5e1c16','#e0b566')}.items():
        open(O+f'i_{name}{suf}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96"><g fill="{fl}" stroke="{ln}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">{body}</g><g fill="none" stroke="{ht}" stroke-width=".9" stroke-linecap="round">{hatch}</g></svg>')
icon('status','<path d="M24 5C14 5 10 12 10 21V33L18 42H30L38 33V21C38 12 34 5 24 5z"/><path d="M10 22H21L24 26 27 22H38" fill="none"/><path d="M14 22.5 20 25.5M34 22.5 28 25.5" stroke-width="2.6" stroke="#0d0704"/><path d="M24 5V42" fill="none"/>','<path d="M20 31V38M17.5 30V36M28 31V38M30.5 30V36M14 12 20 9M13 15 20 12M13 18 20 15"/>')
icon('gear','<path d="M24 14C19 14 15 12 12 10V24C12 33 17 39 24 43 31 39 36 33 36 24V10C33 12 29 14 24 14z"/><path d="M24 14V43M12 24H36" fill="none"/><path d="M39 4 9 34M12 28 18 36M8 38 12 34" fill="none" stroke-width="2.4"/>','<path d="M26 17H33M26 20H33M26 28H33M26 31H31M26 34H29"/>')
icon('bag','<path d="M17 14C17 7 31 7 31 14" fill="none"/><path d="M11 15H37L40 38C40 41 38 43 35 43H13C10 43 8 41 8 38z"/><path d="M10 15C10 26 17 29 24 29 31 29 38 26 38 15z"/><path d="M21 26H27V34H21z"/>','<path d="M12 33 17 38M12 37 16 41M31 41 36 36M27 41 36 32M14 19 20 25M19 18 26 25"/>')
icon('quest','<path d="M13 9H37V36H13z"/><path d="M13 9C13 4 6 4 6 9 6 12 9 13 13 13M37 36C37 41 44 41 44 36 44 33 41 32 37 32M13 36C13 41 16 42 19 42H40" fill="none"/><circle cx="25" cy="31" r="4.5"/>','<path d="M18 14H32M18 18H32M18 22H28M22 38 21 44M28 38 29 44"/>')
icon('map','<path d="M6 11 18 7 30 11 42 7V37L30 41 18 37 6 41z"/><path d="M18 7V37M30 11V41" fill="none"/>','<path d="M10 32C14 26 14 20 22 21 30 22 27 31 37 27M35 12 39 16M39 12 35 16M9 17 12 14 15 17M21 13 23 11 26 14"/>')
icon('codex','<path d="M24 12C19 8 12 7 5 8V38C12 37 19 38 24 42 29 38 36 37 43 38V8C36 7 29 8 24 12z"/><path d="M24 12V42" fill="none"/>','<path d="M9 14C13 14 17 15 20 17M9 19C13 19 17 20 20 22M9 24C13 24 17 25 20 27M28 27C31 25 35 24 39 24M28 32C31 30 35 29 39 29"/><path d="M34 11 36 15 40 15 37 18 38 21 34 19 30 21 31 18 28 15 32 15z" fill="#a37a3c" stroke="none"/>')
icon('attack','<path d="M41 5 38 14 18 34 14 30 34 10z"/><path d="M10 27 21 38M15 33 7 41" fill="none" stroke-width="2.6"/><circle cx="6.5" cy="41.5" r="2.6"/>','<path d="M36 10 17 31M22 41 26 37M27 42 31 38M32 43 36 39"/>')
icon('guard','<path d="M24 5C18 9 12 10 8 10V23C8 33 15 40 24 44 33 40 40 33 40 23V10C36 10 30 9 24 5z"/><path d="M24 11C20 14 16 15 13 15V24C13 31 18 36 24 39 30 36 35 31 35 24V15C32 15 28 14 24 11z" fill="none"/><path d="M24 17V32M17 23H31" fill="none" stroke-width="3"/>','<path d="M27 34 33 28M27 37 35 29"/>')
icon('skill','<path d="M24 4 28 18 42 14 32 24 42 34 28 30 24 44 20 30 6 34 16 24 6 14 20 18z"/><circle cx="24" cy="24" r="4.5"/>','<path d="M24 8V18M24 30V40M10 16 18 21M38 32 30 27M38 16 30 21M10 32 18 27"/>')
icon('spell','<path d="M24 4C30 13 37 18 36 29 35 38 30 43 24 43 18 43 12 38 12 30 12 24 16 22 17 16 20 18 21 20 21 23 24 18 25 11 24 4z"/><path d="M24 26C28 30 29 33 28 36 27 39 21 39 20 36 19 32 23 30 24 26z"/>','<path d="M31 27C33 32 31 36 29 39M15 30C15 35 17 38 19 40"/>')
icon('flee','<path d="M15 5H27V26C27 29 30 30 34 31 40 32 42 35 42 39H13C13 34 15 30 15 25z"/><path d="M13 39H42V43H13zM15 11H27" />','<path d="M10 14H4M10 20H2M10 26H4M19 30 24 34M23 27 28 32M18 15H24M18 19H24"/>')
icon('item','<path d="M20 5H28V14C36 18 39 24 38 31 37 39 32 43 24 43 16 43 11 39 10 31 9 24 12 18 20 14z"/><path d="M18 5H30M11 28H37" fill="none"/>','<path d="M15 33 20 38M15 37 18 40M22 31 32 39M28 31 35 36"/>')
print(sum(os.path.getsize(O+x) for x in os.listdir(O) if x.endswith('.svg')))
# ---- 문장 방패 아이콘 · 타원 명판 단추 · 햇살 새김 · 금속 카드 틀
SH='M5 5C11 6.5 18 5 24 2.5 30 5 37 6.5 43 5V27C43 37 34 43 24 46.5 14 43 5 37 5 27z'
def shield(n,c1,c2,on):
    src=open(O+f'i_{n}.svg').read();inner=src[src.index('<g'):src.rindex('</svg>')]
    inner=inner.replace('#dcb877','#2a1a0e').replace('#3a2616','#d9cdb4').replace('#a37a3c','#6b5638')
    rim='#ffe2a0' if on else '#b9985c'
    open(O+f's_{n}{"_on" if on else ""}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 49" width="96" height="98"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><path d="{SH}" fill="url(#a)" stroke="#120a05" stroke-width="3"/><path d="{SH}" fill="none" stroke="{rim}" stroke-width="1.5"/><path d="M8.5 8.8C14 9.5 19 8.4 24 6.3 29 8.4 34 9.5 39.5 8.8V27C39.5 35 32 40 24 42.8 16 40 8.5 35 8.5 27z" fill="none" stroke="{rim}" stroke-width=".6" opacity=".7"/><g transform="translate(8.6 8.6) scale(.64)">{inner}</g><path d="{SH}" fill="url(#m)" opacity=".5"/></svg>')
for n,a,b in (('status','#35638c','#142a42'),('gear','#7d2a22','#360d0a'),('bag','#a8843c','#543a12'),('quest','#35638c','#142a42'),('map','#566b3f','#22301a'),('codex','#7d2a22','#360d0a')):
    shield(n,a,b,0);shield(n,a,b,1)
def cart(name,fill,l1,l2):
    P='M20 3H100Q104 10 112 12Q117 20 117 30Q117 40 112 48Q104 50 100 57H20Q16 50 8 48Q3 40 3 30Q3 20 8 12Q16 10 20 3z';Q='M23 7H97Q102 14 109 15Q113 22 113 30Q113 38 109 45Q102 46 97 53H23Q18 46 11 45Q7 38 7 30Q7 22 11 15Q18 14 23 7z'
    open(O+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60" width="120" height="60"><path d="{P}" fill="{fill}" stroke="{l1}" stroke-width="1.6"/><path d="{Q}" fill="none" stroke="{l2}" stroke-width=".9"/></svg>')
cart('cart.svg','#dcd3bf','#7d7049','#a89a6c');cart('cart_on.svg','#5c1a18','#2d0b0a','#c79a55')
rays=''.join(f'<path d="M{400+math.cos(a)*r1:.0f} {400+math.sin(a)*r1:.0f}Q{400+math.cos(a+.05)*(r1+r2)/2:.0f} {400+math.sin(a+.05)*(r1+r2)/2:.0f} {400+math.cos(a)*r2:.0f} {400+math.sin(a)*r2:.0f}"/>' for i in range(48) for a in [i*math.pi/24] for r1,r2 in [((120,390) if i%2==0 else (120,300))])
open(O+'sun.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800"><g fill="none" stroke="#6f5a36" stroke-width="1.6" opacity=".34">{rays}<circle cx="400" cy="400" r="112"/><circle cx="400" cy="400" r="104"/><circle cx="400" cy="400" r="70"/></g></svg>')
def card(name,a,b,c):
    k=f'<path d="M2 40V14L14 2H40V9H17L9 17V40z" fill="url(#m)" stroke="#0c0604" stroke-width="1"/><path d="M4 4H16L4 16z" fill="{c}" stroke="#0c0604" stroke-width="1"/><circle cx="7.6" cy="7.6" r="1.7" fill="#fff" opacity=".55"/><path d="M12 12 24 13 20 16 17 20 13 24z" fill="{c}" stroke="#0c0604" stroke-width=".7"/>'
    cs=''.join(f'<g transform="{t}">{k}</g>' for t in ('','translate(120 0) scale(-1 1)','translate(0 120) scale(1 -1)','translate(120 120) scale(-1 -1)'))
    open(O+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{a}"/></linearGradient></defs><path d="M39 2H81V9H39zM39 111H81V118H39zM2 39H9V81H2zM111 39H118V81H111z" fill="{b}" stroke="none"/><path d="M39 2H81M39 9H81M39 111H81M39 118H81M2 39V81M9 39V81M111 39V81M118 39V81" stroke="#0c0604" stroke-width="1"/><path d="M39 4H81M39 113H81M4 39V81M113 39V81" stroke="{a}" stroke-width="1"/>{cs}</svg>')
card('card_normal.svg','#a08a62','#5d4a30','#8d7444');card('card_enhanced.svg','#e0a562','#8a5120','#c8893e');card('card_elite.svg','#b08be0','#53317f','#c9a552');card('card_boss.svg','#e0603f','#7e1c14','#d9ae52')
