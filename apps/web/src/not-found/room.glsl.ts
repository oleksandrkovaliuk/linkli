/* The bathroom, ray marched but coloured like a flat drawing: one tone per thing, no light and shadow.
   Units are about a metre; the floor is y = 0 and you look down -z.
   Stick is one solid: its body, legs and arms are melted together, not put next to each other. */

export const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

export const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float tall;     // half the height you see, in metres
uniform mat3 turn;      // from the world into its body
uniform vec3 seat;      // the middle of its underside
uniform vec3 a0,a1,a2,a3; // the free leg: hip, knee, ankle, toe
uniform vec3 b0,b1,b2,b3; // the other leg
uniform vec3 la,lb,ra,rb; // left and right elbow and hand
uniform vec3 phone;
uniform mat3 hold;      // from the world into the phone
uniform vec3 paper;     // the toilet roll, and how far it has rolled
uniform float spin;
uniform float flown;    // 1 once the roll has left the room: then it is drawn on the glass
uniform vec3 tail;      // the loose end of the paper, once it is thrown
uniform float light;
uniform float flash;
uniform float live;     // 1 while the phone is turned round, and its screen shows what its camera sees
uniform float big;      // the phone, held out towards you
uniform float dim;      // how far the lights are turned down
uniform vec2 eyes;      // where they look
uniform vec4 lids;      // how open left and right are, how cross, how pleased
uniform float span;     // how far it reaches from its middle
uniform float front;    // nothing is nearer to you than this
uniform float night;    // 1 in the dark theme, where Stick is white


float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rect(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float rod(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float both(vec2 w){return min(max(w.x,w.y),0.)+length(max(w,0.));}

vec3 inBody(vec3 p){return turn*(p-seat);}
float body(vec3 p){
  vec3 q=inBody(p)-vec3(0.,.285,0.);
  float r=q.y>0.?.155:.02;
  vec2 e=abs(q.xy)-vec2(.37,.155)+r;
  float d=min(max(e.x,e.y),0.)+length(max(e,0.))-r;
  return both(vec2(d,abs(q.z)-.07))-.13;
}
float leg(vec3 p,vec3 h,vec3 k,vec3 f,vec3 t){
  return min(min(rod(p,h,k,.062),rod(p,k,f,.062)),rod(p,f,t,.062));
}
float arm(vec3 p,float side,vec3 e,vec3 h){
  vec3 s=seat+vec3(side*.45,.16,0.)*turn;
  float d=min(rod(p,s,e,.044),rod(p,e,h,.044));
  d=smin(d,length(p-h)-.058,.05);
  return smin(d,rod(p,h+vec3(-side*.01,.03,.02),h+vec3(-side*.055,.045,.03),.026),.03);
}
float arms(vec3 p){return min(arm(p,-1.,la,lb),arm(p,1.,ra,rb));}
float reach; // from the last point looked at to the nearest arm
float stilts(vec3 p){
  reach=arms(p);
  float d=smin(smin(body(p),leg(p,a0,a1,a2,a3),.12),leg(p,b0,b1,b2,b3),.12);
  return smin(d,reach,.022);
}
float oval(vec2 p){return (length(p*vec2(1.22,1.))-.42)*.82;}
float bowl(vec3 p){
  p.z-=.1;
  vec3 q=(p-vec3(0.,.47,0.))/vec3(.33,.38,.41);
  float d=max((length(q)-1.)*.33,p.y-.47);
  d=smin(d,box(p-vec3(0.,.14,-.14),vec3(.18,.15,.28),.07),.16);
  return max(d,-(length((p-vec3(0.,.47,.03))/vec3(.21,.26,.28))-1.)*.21);
}
float cistern(vec3 p){
  return min(box(p-vec3(0.,.88,-.54),vec3(.36,.36,.10),.06),box(p-vec3(0.,1.25,-.53),vec3(.385,.03,.13),.03));
}
float cover(vec3 p){
  float o=oval(p.xz-vec2(0.,.1));
  float ring=both(vec2(max(o,-(o+.115)),abs(p.y-.485)-.008))-.014;
  vec3 q=p-vec3(0.,.84,-.38);q.z+=q.y*.08;
  return min(ring,both(vec2(oval(q.xy*vec2(1.,1.04)),abs(q.z)-.008))-.014);
}
float roll(vec3 p){
  if(flown>.5)return 9.;
  vec3 q=p-paper;
  float c=cos(spin),s=sin(spin);q.yz=mat2(c,s,-s,c)*q.yz;
  float d=both(vec2(abs(length(q.yz)-.066)-.036,abs(q.x)-.09))-.006;
  return min(d,box(q-vec3(0.,-.11,.1),vec3(.094,.12,.004),.003));
}
float ribbon(vec3 p){
  vec3 d=tail-paper;float l=dot(d,d);
  if(l<.001)return 9.;
  float h=clamp(dot(p-paper,d)/l,0.,1.);
  vec3 q=p-paper-d*h;
  q.y-=sin(h*11.-spin*.7)*.07*h;q.x-=sin(h*7.+spin*.4)*.05*h;
  return (both(vec2(abs(q.x)-.088,length(q.yz)-.004))-.003)*.6;
}
float holder(vec3 p){
  vec3 q=p-vec3(.92,.86,-.52);
  return min(rod(q,vec3(-.14,0.,0.),vec3(.14,0.,0.),.018),rod(q,vec3(.14,0.,0.),vec3(.14,0.,-.2),.018));
}
float pot(vec3 p){
  p-=vec3(-1.12,0.,-.34);
  float r=length(p.xz);
  float d=both(vec2(r-.092-p.y*.16,abs(p.y-.12)-.10))-.008;
  d=min(d,both(vec2(r-.148,abs(p.y-.245)-.027))-.008);
  d=min(d,both(vec2(r-.135-p.y*.8,abs(p.y-.012)-.005))-.006);
  return max(d,-max(r-.136,.258-p.y));
}
vec4 blade; // of the nearest leaf: across it, along it (0 to 1), its tone, how far away it is
/* Grows up from the pot and bends over outwards, folded along the middle. */
void leaf(vec3 p,float a,float lean,float bow,float l,float wide,float shade){
  float c=cos(a),s=sin(a);
  p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
  float h=clamp(p.y,0.,l),k=h/l;
  float w=wide*pow(max(sin(3.1416*(.07+.93*pow(k,.92))),0.),.72);
  float off=p.x-lean*h-bow*h*h+.30*sqrt(p.z*p.z+.00006);
  float slope=lean+2.*bow*h;
  float d=(both(vec2(length(vec2(max(abs(p.z)-w,0.),p.y-h)),abs(off)/sqrt(1.+slope*slope)-.002))-.004)*.62;
  if(d<blade.w)blade=vec4(p.z,k,shade,d);
}
float leaves(vec3 p){
  p-=vec3(-1.12,.24,-.34);
  blade=vec4(0.,0.,0.,9.);
  leaf(p,-1.75,.10,.15,.64,.098,.30);
  leaf(p,-.72,.24,.62,.54,.098,.08);
  leaf(p,-2.45,.26,.60,.53,.098,.14);
  leaf(p,.50,.42,1.20,.37,.094,.60);
  leaf(p,2.62,.42,1.20,.38,.094,.50);
  leaf(p,1.12,.24,1.00,.40,.090,1.);
  leaf(p,2.05,.16,.72,.48,.092,.78);
  return blade.w;
}
vec3 inPhone(vec3 p){return hold*(p-phone)/big;}
float handset(vec3 p){vec3 q=inPhone(p);return both(vec2(rect(q.xy,vec2(.070,.144),.026),abs(q.z)-.007))*big-.003*big;}
/* Far from a thing, the distance to a plain shape around it will do. */
float map(vec3 p){
  float d=length(p-seat-vec3(0.,.1,.1))-span;
  reach=9.;
  if(d<.15)d=stilts(p);
  d=min(d,handset(p));
  float b=box(p-vec3(0.,.64,-.08),vec3(.41,.66,.62),.01);
  d=min(d,b>.1?b:min(min(bowl(p),cover(p)),cistern(p)));
  b=length(p-vec3(.92,.86,-.52))-.24;
  d=min(d,b>.1?b:holder(p));
  b=length(p-paper)-.27;
  d=min(d,b>.1?b:roll(p));
  d=min(d,ribbon(p));
  b=length(p-vec3(-1.12,.48,-.34))-.62;
  return min(d,b>.1?b:min(pot(p),leaves(p)));
}
vec3 normal(vec3 p){
  vec2 e=vec2(.0012,-.0012);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
}
float px;
float ink(float d){return smoothstep(px,-px,d);}
vec3 tone(vec3 day,vec3 dark){return mix(day,dark,night);}

/* A few bricks showing through the paint. */
float brick(vec2 p,vec2 at){return ink(rect(p-at,vec2(.095,.036),.012));}
float bricks(vec2 p,vec2 at){
  p-=at;
  return max(max(brick(p,vec2(0.)),brick(p,vec2(.215,0.))),max(brick(p,vec2(.107,.095)),brick(p,vec2(-.107,-.095))));
}
vec3 wall(vec2 p){
  vec3 col=tone(vec3(.955,.925,.880),vec3(.205,.215,.270));
  float b=max(max(bricks(p,vec2(-1.45,1.05)),bricks(p,vec2(.62,1.62))),max(bricks(p,vec2(1.48,.62)),bricks(p,vec2(-.72,.52))));
  col=mix(col,tone(vec3(.905,.790,.700),vec3(.275,.265,.320)),b);
  // its portrait, by itself
  vec2 q=p-vec2(1.02,1.24);
  col=mix(col,tone(vec3(.13,.13,.14),vec3(.07,.07,.085)),ink(rect(q,vec2(.20,.235),.012)));
  float in_=ink(rect(q,vec2(.178,.213),.004));
  col=mix(col,tone(vec3(.80,.835,.80),vec3(.37,.41,.44)),in_);
  vec3 me=tone(vec3(.105,.107,.118),vec3(.93,.935,.95)),not_=tone(vec3(1.),vec3(.09));
  vec2 w=q-vec2(0.,-.045);
  col=mix(col,me,in_*ink(min(rect(w,vec2(.118,.070),.045),min(rect(w-vec2(-.055,-.12),vec2(.014,.11),.014),rect(w-vec2(.055,-.12),vec2(.014,.11),.014)))));
  // one eyebrow up, a crown and a moustache
  col=mix(col,not_,in_*ink(max(rect(w-vec2(-.036,.022),vec2(.0125,.024),.0125),w.y-.026)));
  col=mix(col,not_,in_*ink(rect(w-vec2(.036,.022),vec2(.0125,.024),.0125)));
  vec2 m=vec2(abs(w.x)-.028,w.y+.022);
  col=mix(col,vec3(.80,.55,.33),in_*ink(max(length(m*vec2(.62,1.))-.0185,-length(m-vec2(.012,.020))+.019)));
  vec2 c=q-vec2(0.,.016);
  float spikes=.036+.034*abs(fract(c.x/.056)*2.-1.);
  col=mix(col,vec3(.93,.72,.34),in_*ink(max(max(abs(c.x)-.070,-c.y+.006-.0),(c.y-spikes)*.6)));
  // skirting
  return mix(col,tone(vec3(.99,.98,.96),vec3(.29,.30,.36)),ink(p.y-.085));
}
/* The colours of the rolls in the hall, and of the one on the glass. */
vec3 sheet(vec3 p){
  vec3 q=p-paper,white=vec3(.988,.984,.969);
  if(roll(p)>.006)return white;
  float c=cos(spin),s=sin(spin);q.yz=mat2(c,s,-s,c)*q.yz;
  float r=length(q.yz);
  if(abs(q.x)>.0935&&r<.106){
    if(r<.042)return vec3(.765,.604,.447);
    return mix(vec3(.922,.906,.867),vec3(.863,.843,.796),ink(abs(r-.074)-.0015));
  }
  if(q.z<.05||q.y>.008)return white;
  return mix(vec3(.922,.910,.882),vec3(.827,.808,.765),ink(abs(q.y-.005)-.002)*step(fract(q.x/.016),.56));
}
/* The same pot as the one in the hall. */
vec3 clay(vec3 p,vec3 n){
  p-=vec3(-1.12,0.,-.34);
  float r=length(p.xz);
  if(r<.139&&p.y>.24)return tone(vec3(.357,.263,.204),vec3(.216,.161,.165));
  vec3 col=tone(vec3(.80,.56,.44),vec3(.56,.40,.36));
  if(p.y>.272&&n.y>.6)return col*1.16;
  float u=p.x/max(r,.01);
  col*=1.+.10*exp(-pow((u+.5)*3.5,2.))-.22*smoothstep(0.,1.,u)-.06*smoothstep(-.7,-1.,u);
  if(p.y>.21)return col*1.06;
  return col*mix(.86,1.,smoothstep(.186,.188,.374-p.y));
}
vec3 ground(vec2 p){
  vec3 col=tone(vec3(.865,.700,.530),vec3(.330,.270,.265));
  float row=floor(p.y/.21);
  vec2 q=vec2(mod(p.x+row*.77,1.5),mod(p.y,.21));
  col*=1.-.10*max(ink(q.y-.007),ink(q.x-.007));
  // a rug, and flat dark patches where things stand
  float rug=length((p-vec2(0.,.42))/vec2(.80,.48))-1.;
  col=mix(col,tone(vec3(.93,.90,.86),vec3(.42,.43,.52)),ink(rug*.5));
  col=mix(col,tone(vec3(.45,.60,.56),vec3(.30,.32,.42)),ink(abs(rug*.5+.055)-.012));
  col*=1.-.30*smoothstep(1.,.45,length((p-vec2(-1.10,-.31))/vec2(.27,.21)));
  float under=length((p-vec2(0.,.02))/vec2(.31,.40))-1.;
  return col*mix(1.,.86,ink(under*.3));
}

void main(){
  vec2 uv=(2.*gl_FragCoord.xy-size)/size.y;
  vec3 to=vec3(0.,.66+.15*(tall-.90),0.),ro=to+vec3(0.,1.75,7.);
  vec3 f=normalize(to-ro),r=vec3(1.,0.,0.),u=cross(r,f);
  float far=length(to-ro);
  vec3 rd=normalize(f+(uv.x*r+uv.y*u)*tall/far),you=ro;
  px=1.2*tall/size.y;
  // Floor and wall are planes: no need to march to them.
  float down=rd.y<0.?-ro.y/rd.y:99.,back=(-.68-ro.z)/rd.z,end=min(down,back);
  bool seen=false; // through the phone's camera
  vec2 at=vec2(0.);
  float t=(front-ro.z)/rd.z,past=9.;
  bool hit=false;
  for(int i=0;i<200;i++){
    if(i>109&&!seen)break;
    float d=map(ro+rd*t);
    past=min(past,reach);
    if(d<max(.0004*t,seen?.0008:0.)){
      vec3 q=inPhone(ro+rd*t);
      if(live>.5&&!seen&&q.z<-.004&&handset(ro+rd*t)<.004&&rect(q.xy,vec2(.0665,.1405),.0225)<0.){
        // The same scene again, from where the lens is.
        seen=true;at=q.xy;
        ro=phone+vec3(-.030,.100,.022)*hold*big;
        rd=normalize(vec3(at-vec2(0.,.040),.110))*hold;
        down=rd.y<0.?-ro.y/rd.y:99.;back=rd.z<0.?(-.68-ro.z)/rd.z:99.;end=min(down,back);
        t=0.;past=9.;px*=8.;
        continue;
      }
      hit=true;break;
    }
    t+=d*.95;
    if(t>end)break;
  }
  vec3 p=ro+rd*t,n=hit?normal(p):vec3(0.);
  float e=.006,s=stilts(p);
  float up=mix(.90,1.,smoothstep(.30,.36,n.y)); // the only shading: tops are a tone lighter
  vec3 col;
  if(!hit)col=down<back?ground((ro+rd*down).xz):wall((ro+rd*back).xy);
  else if(handset(p)<e){
    vec3 q=inPhone(p);
    col=vec3(.385,.392,.412);
    col=mix(col,vec3(.60,.61,.635),ink(-rect(q.xy,vec2(.0665,.1405),.0225)));
    vec2 m=q.xy-vec2(-.030,.100);
    col=mix(col,vec3(.455,.462,.485),ink(rect(m,vec2(.033,.034),.012)));
    float lens=min(length(m-vec2(-.0145,.0150)),min(length(m-vec2(-.0145,-.0150)),length(m-vec2(.0145,0.))));
    col=mix(col,vec3(.62,.63,.655),ink(lens-.0122));
    col=mix(col,vec3(.07,.07,.085),ink(lens-.0098));
    col=mix(col,vec3(.98,.95,.86),ink(length(m-vec2(.0150,.0225))-.0042));
    if(q.z<-.004)col=live>.5?mix(vec3(.60,.61,.635),vec3(.04,.04,.05),ink(rect(q.xy,vec2(.0705,.1445),.0265))):vec3(.86,.93,1.);
  }else if(s<e){
    vec3 mine=tone(vec3(.105,.107,.118),vec3(.945,.95,.965));
    col=mine;
    vec3 q=inBody(p);
      // A hairline on the body along the edge of an arm that passes in front of it.
    float hair=ink(past-.009)*smoothstep(.012,.016,arms(p))*smoothstep(.12,.2,distance(vec3(abs(q.x),q.yz),vec3(.45,.16,0.)));
    col=mix(col,tone(vec3(.215,.22,.24),vec3(.80,.81,.85)),hair);
    // Lit by the screen: whatever is near it, in front of it and turned towards it.
    float off=distance(p,phone);
    float glow=light*(1.-smoothstep(.0,.52,off))*smoothstep(-.1,.6,dot(n,phone-p)/off)*smoothstep(-.1,.5,-inPhone(p).z/off);
    col=mix(col,tone(vec3(.25,.30,.42),vec3(.80,.87,1.)),glow*.6);
    if(q.z>.1&&body(p)<.02&&arms(p)>.012){
      float high=.096*max(1.,max(lids.x,lids.y));
      vec2 c=vec2(q.x-eyes.x*.075,q.y-.325-eyes.y*.045);
      float side=sign(c.x),open=side<0.?lids.x:lids.y;
      float in_=abs(c.x)-.148; // towards its ear
      float d=rect(vec2(in_,c.y),vec2(.050,high),.050);
      d=max(d,c.y-mix(-high+.022,high+.004,min(open,1.))-lids.z*(in_*.75-.030));
      d=max(d,-high-.004+lids.w*(high*1.05-in_*in_*22.)-c.y);
      if(open>.15)col=mix(col,tone(vec3(1.),vec3(.09,.09,.10)),ink(d));
    }
  }
  else if(cover(p)<e){
    col=tone(vec3(.99,.985,.975),vec3(.36,.38,.46))*mix(.94,1.,up);
    if(p.y>.55&&oval((p.xy-vec2(0.,.84))*vec2(1.,1.04))<-.045)col*=.94;
  }
  else if(bowl(p)<e){
    col=tone(vec3(.97,.965,.955),vec3(.33,.35,.43))*up;
    if(p.y<.465&&p.y>.2&&length((p.xz-vec2(0.,.13))/vec2(.215,.285))<1.&&n.y>0.)col=tone(vec3(.62,.80,.86),vec3(.16,.18,.24));
  }
  else if(cistern(p)<e)col=tone(vec3(.905,.895,.88),vec3(.27,.285,.355))*mix(.96,1.04,smoothstep(.3,.36,n.y));
  else if(min(roll(p),ribbon(p))<e)col=sheet(p);
  else if(holder(p)<e)col=tone(vec3(.12,.12,.13),vec3(.06,.06,.075));
  else if(pot(p)<e)col=clay(p,n);
  else{
    leaves(p);
    // Older leaves at the back are darker, and all of them are down in the pot.
    col=mix(vec3(.31,.46,.39),vec3(.50,.66,.52),blade.z);
    col*=mix(.74,1.12,smoothstep(-.35,.85,dot(n,vec3(-.45,.70,.55))));
    col*=mix(.62,1.,smoothstep(0.,.42,blade.y));
    col=mix(col,col*1.22+.02,ink(abs(blade.x)-.0035*(1.-blade.y))*step(.0,n.z+.4));
    col*=tone(vec3(1.),vec3(.80));
  }
  // The phone's flash: it lights what is in front of it, and blinds you only if that is you.
  vec3 led=phone+vec3(-.015,.1225,.012)*hold*big;
  if(!hit){p=ro+rd*end;n=down<back?vec3(0.,1.,0.):vec3(0.,0.,1.);}
  vec3 ray=led-p;
  float off=length(ray);
  float lit=flash*smoothstep(-.1,.35,dot(n,ray)/off)*smoothstep(-.5,.3,inPhone(p-led+phone).z/off)/(.55+off*off*.55);
  float dark=dim*(seen?.45:1.);
  bool glass=!seen&&hit&&handset(p)<e&&inPhone(p).z<-.004;
  if(!glass)col*=mix(vec3(1.),tone(vec3(.50,.52,.62),vec3(.56,.58,.70)),dark*(1.-clamp(lit,0.,1.)));
  col=mix(col,vec3(1.),clamp(lit-.55,0.,.55)*(hit&&s<e?.3:.8));
  if(!seen){
    float star=length(ro+rd*max(dot(led-ro,rd),0.)-led);
    float facing=smoothstep(-.1,.4,inPhone(you-led+phone).z/distance(you,led));
    col=mix(col,vec3(1.),clamp(flash*facing*(.45+.07/(star+.03)),0.,1.));
  }else{
    px/=8.;
    col=mix(col,vec3(.05,.05,.06),.72*ink(at.y+.094));
    float button=length(at-vec2(0.,-.1165));
    col=mix(col,vec3(1.),max(ink(button-.0105),ink(abs(button-.0145)-.0014)));
    col=mix(col,vec3(.03),ink(rect(at-vec2(0.,.1265),vec2(.018,.0055),.0055)));
  }
  gl_FragColor=vec4(col,1.);
}`

/** Smooths the stairs in the edges (FXAA). */
export const SMOOTH = `
precision highp float;
uniform sampler2D picture;
uniform vec2 size;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 at(vec2 o){return texture2D(picture,(gl_FragCoord.xy+o)/size).rgb;}
void main(){
  vec3 mid=at(vec2(0.));
  float nw=luma(at(vec2(-1.,1.))),ne=luma(at(vec2(1.,1.))),sw=luma(at(vec2(-1.,-1.))),se=luma(at(vec2(1.,-1.))),m=luma(mid);
  float lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));
  if(hi-lo<.02){gl_FragColor=vec4(mid,1.);return;}
  vec2 d=vec2(nw+ne-sw-se,nw+sw-ne-se);d.x=-d.x;
  d=clamp(d/(min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.03125,.0078)),-8.,8.);
  vec3 a=.5*(at(d*(1./3.-.5))+at(d*(2./3.-.5)));
  vec3 b=a*.5+.25*(at(d*-.5)+at(d*.5));
  float l=luma(b);
  gl_FragColor=vec4(l<lo||l>hi?a:b,1.);
}`
