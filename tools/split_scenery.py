"""Rebuild the registered pixel-art planes from the original illustrations.
Run from the repo root with Python, Pillow and numpy. The game loads baked WebPs.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ART = Path('art')
def polygon(size, points):
    mask = Image.new('1', size)
    ImageDraw.Draw(mask).polygon(points, fill=1)
    return np.array(mask)

def plane(folder, name, rgb, mask=None):
    folder.mkdir(parents=True, exist_ok=True)
    image = Image.fromarray(rgb.astype('uint8'))
    if mask is not None:
        image.putalpha(Image.fromarray((mask * 255).astype('uint8')))
    image.save(folder / (name + '.webp'), lossless=True, method=5)

def celestial(rgb, center, radius, moon_mask):
    # Fill the small patch hidden by clouds by radial sampling on the SAME disc.
    x0,y0 = center
    y,x = np.indices(rgb.shape[:2])
    dx,dy = x-x0,y-y0
    dist=np.hypot(dx,dy)
    alpha=dist<=radius
    out=rgb.copy()
    missing=alpha & ~moon_mask
    for angle in [1.3,-1.3,2.4,-2.4,3.14,.6]:
        sx=np.clip(np.rint(x0+dx*np.cos(angle)-dy*np.sin(angle)).astype(int),0,rgb.shape[1]-1)
        sy=np.clip(np.rint(y0+dx*np.sin(angle)+dy*np.cos(angle)).astype(int),0,rgb.shape[0]-1)
        use=missing & moon_mask[sy,sx]
        out[use]=rgb[sy[use],sx[use]]
        missing &= ~use
    out[missing]=[48,183,213]
    box=(slice(y0-radius,y0+radius+1),slice(x0-radius,x0+radius+1))
    return out[box],alpha[box]

def school_layers():
    rgb=np.array(Image.open(ART/'school.webp').convert('RGB'))
    r,g,b=rgb.astype(float).transpose(2,0,1);y,x=np.indices(r.shape)
    out=ART/'layers/school'
    # Detailed silhouette landmarks at ridge peaks, chimneys and finials.
    ridge=[(0,164),(24,153),(44,151),(63,136),(68,140),(68,123),(76,125),(80,119),(96,106),(97,97),(100,102),(102,111),(119,127),(120,118),(127,120),(129,139),(143,140),(143,118),(155,117),(158,139),(252,139),(256,123),(260,113),(264,127),(268,130),(272,100),(275,95),(279,68),(283,88),(286,85),(288,48),(291,43),(293,29),(296,45),(299,48),(317,18),(320,12),(319,0),(324,4),(324,16),(342,47),(345,46),(348,29),(352,48),(354,84),(357,84),(360,69),(365,96),(369,100),(374,130),(378,120),(381,111),(385,130),(388,140),(486,139),(489,120),(500,117),(503,140),(512,136),(529,117),(542,107),(545,97),(548,108),(562,124),(568,130),(570,122),(575,125),(578,140),(590,140),(590,122),(599,122),(603,149),(622,153),(640,157)]
    ridge_y=np.interp(x[0],*[np.array(ridge)[:,i] for i in [0,1]])
    building=y>=ridge_y
    tree_shape=((x<114)|(x>562)) & (b<36)&(r<30)&(g<24)
    tree_shape|=polygon((640,360),[(0,291),(26,280),(54,288),(95,307),(93,328),(139,359),(0,359)])|polygon((640,360),[(640,281),(600,288),(578,300),(542,332),(507,359),(640,359)])
    sky=~building & ~tree_shape
    radius=np.hypot(x-523,y-48)
    moon_mask=(radius<46)&(g>120)&(g>r*.8)&(b>132)
    moon,alpha=celestial(rgb,(523,48),42,moon_mask)
    plane(out,'moon',moon,alpha)
    lunar_halo=(radius<89)&(g>r*.84)&(g>18)
    clouds=sky & (r>25)&(r>g*1.95)&(b>r*.86)&(b>90)&~moon_mask
    plane(out,'clouds',rgb,clouds)
    stars=sky & ~clouds & ~lunar_halo & ((g>60)|(r>135))
    plane(out,'stars',rgb,stars)
    # The moving moon and clouds have empty sky behind them at every position.
    backdrop=np.empty_like(rgb);backdrop[:]=[17,3,69]
    plane(out,'sky',backdrop[:1,:1])
    water=polygon((640,360),[(50,313),(164,309),(467,309),(590,313),(576,338),(520,359),(113,359),(69,333)]) & ~tree_shape
    windows=building & ~tree_shape & (y>103)&(y<292)&(r>138)&(r>b*1.14)&(g>48)
    bell=(abs(x-321)<=np.where(y<106,2,np.where(y<115,4,8)))&(y>=101)&(y<124)&(r>=48)&(b<r*1.3)
    plane(out,'bell',rgb[101:124,311:331],bell[101:124,311:331])
    base=rgb.copy();base[bell]=[32,12,47];base[windows]=(base[windows]*[.63,.43,.65]).astype('uint8')
    base[water]=(base[water]*.66).astype('uint8')
    plane(out,'masonry',base,building&~tree_shape)
    plane(out,'windows',rgb,windows&~bell)
    plane(out,'water',rgb,water)
    plane(out,'foreground',rgb,tree_shape)
    face=Image.fromarray(rgb[60:94,304:338].copy())
    d=ImageDraw.Draw(face)
    for endpoint in [(7,8),(27,8),(17,4),(20,20)]:d.line([(17,17),endpoint], fill='#ffe969',width=3)
    plane(out,'dial',np.array(face))

def other_cover(name):
    rgb=np.array(Image.open(ART/(name+'-cover.webp')).convert('RGB'))
    out=ART/('layers/'+name);r,g,b=rgb.astype(float).transpose(2,0,1);y,x=np.indices(r.shape)
    if name=='yard':
        spot=np.hypot(x-573,y-30)
        moon_mask=(spot<=25)&(g>135)&(b>154)&(g>r*1.08)
        moon,alpha=celestial(rgb,(573,30),22,moon_mask)
        plane(out,'moon',moon,alpha)
        # Clouds that occlude the yard moon stay in their own plane.
        cloud_zone=polygon((640,360),[(400,0),(640,0),(640,103),(559,79),(528,57),(507,68),(485,51),(449,46),(415,15)])
        clouds=cloud_zone&(g>47)&(b>58)&~moon_mask
        fg=polygon((640,360),[(0,0),(36,0),(40,49),(67,32),(118,0),(150,0),(80,66),(54,106),(48,201),(73,224),(108,229),(127,246),(124,267),(188,318),(178,360),(0,360)])|polygon((640,360),[(640,217),(598,242),(574,289),(520,319),(510,360),(640,360)])
        wet=(y>246)&~fg
        emits=((r>146)&(g>65)&(g>1.3*b)&(x>112)&(x<228)&(y>145)&(y<228))|((x>476)&(x<510)&(y>74)&(y<101)&(g>175))
    else:
        clouds=np.zeros_like(y,dtype=bool);moon_mask=clouds
        fg=polygon((640,360),[(0,189),(57,199),(111,221),(139,256),(175,360),(0,360)])|polygon((640,360),[(640,161),(589,164),(585,248),(572,269),(616,280),(640,284)])
        floor=polygon((640,360),[(81,231),(239,182),(282,164),(314,164),(388,204),(604,251),(640,297),(640,360),(0,360),(0,251)])
        wet=floor&(b+r+g>95)&~fg
        wet&=~polygon((640,360),[(293,225),(410,221),(446,257),(322,268)])
        emits=((r>172)&(g>68)&(y<180)&(x>310))|((b>162)&(r>130)&(y<135)&(x>218)&(x<331))
    base=rgb.copy();base[emits]=(base[emits]*.55).astype('uint8')
    if name=='yard':
        base[moon_mask|clouds]=[17,45,65];plane(out,'clouds',rgb,clouds)
    base[wet]=(base[wet]*.72).astype('uint8')
    plane(out,'architecture',base,~fg)
    plane(out,'lamps',rgb,emits&~fg)
    plane(out,'water',rgb,wet)
    plane(out,'foreground',rgb,fg)

# Wall/floor junction traced on a 200x128 reference for each room.
ROOMS={
 'classroom':[55,29,25,26,29], 'canteen':[44,30,30,30,42], 'gym':[70,29,29,29,70],
 'library':[68,38,38,38,64],'laboratory':[64,38,40,38,55],'computers':[69,39,39,39,64],
 'auditorium':[76,37,35,37,73],'duel-director':[84,35,35,35,84],
 'pitch':[44,39,39,39,42],'bars':[43,42,42,42,44],'greenhouse':[51,49,49,49,51],
 'duel-warden':[92,39,40,39,92],'store':[56,55,55,55,57],'stairs':[57,55,55,55,55],
 'archive':[54,51,51,51,54],'duel-broker':[89,46,46,46,89]}
def room_layers(name,heights):
    rgb=np.array(Image.open(ART/('rooms/'+name+'.webp')).convert('RGB'))
    h,w,_=rgb.shape;y,x=np.indices((h,w));r,g,b=rgb.astype(float).transpose(2,0,1)
    edge=np.interp(x[0]*200/w,[0,16,100,184,200],heights)*h/128
    wall=y<edge
    trim=((x<w*.035)|(x>w*.965)|(y>h*.94))&(np.maximum.reduce([r,g,b])<52)&~wall
    emissive=(np.maximum.reduce([r,g,b])>117)&(np.maximum.reduce([r,g,b])-np.minimum.reduce([r,g,b])>35)&~trim
    base=rgb.copy();base[emissive]=(base[emissive]*.74).astype('uint8')
    out=ART/('layers/rooms/'+name)
    plane(out,'floor',base,~wall&~trim);plane(out,'walls',base,wall);plane(out,'light',rgb,emissive);plane(out,'foreground',rgb,trim)

def route_tiles():
    # Rooms follow the same serpentine ordering as campaign checkpoints.
    for name,columns in [('school',4),('yard',2),('cellar',2)]:
        image=Image.open(ART/(name+'-plan.webp'))
        w,h=image.size
        for index in range(columns*2):
            col=index if index<columns else columns*2-1-index
            row=index//columns
            tile=image.crop((w*col//columns,h*row//2,w*(col+1)//columns,h*(row+1)//2))
            plane(ART/('layers/route/'+name),str(index+1),np.array(tile.convert('RGB')))

if __name__=='__main__':
    school_layers()
    route_tiles()
    for name in ['yard','cellar']:other_cover(name)
    for name,heights in ROOMS.items():room_layers(name,heights)
