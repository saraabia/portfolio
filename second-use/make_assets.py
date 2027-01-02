from pathlib import Path
from reportlab.pdfgen import canvas
from PIL import Image, ImageDraw, ImageFont
import json, math, subprocess
R=Path(__file__).resolve().parent
stories=json.loads((R/'data/stories.json').read_text())
sources=json.loads((R/'data/sources.json').read_text())
outputs=R/'outputs'; outputs.mkdir(exist_ok=True)
# Editorial calendar and static copy deck
from datetime import date,timedelta
schedule=[]
for week in range(4):
  for day,channel,s in [(0,'LinkedIn',stories[(week*2)%6]),(2,'X',stories[(week*2+1)%6]),(4,'YouTube Short' if week%2 else 'Carousel',stories[(week*2)%6])]:
    d=date(2027,1,4)+timedelta(days=week*7+day)
    schedule.append((d.isoformat(),channel,s['id'],s['hook']))
import csv
with (outputs/'content_calendar.csv').open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['proposed_date','channel','research_story','hook','review_status']);w.writerows([[*row,'Draft'] for row in schedule])
with (outputs/'ready_for_review.md').open('w') as f:
    f.write('# SECOND USE — Copy desk\n\nIndependent GenAIx work sample. These are proposed editorial drafts, not published content. Sources and caveats must be checked by a human before distribution.\n\n')
    for s in stories:
      source=next(x for x in sources if x['id']==s['source'])
      f.write(f"## {s['number']} · {s['label']}\n\n**Source:** {source['url']}\n\n**Interpretation boundary:** {s['guardrail']}\n\n### LinkedIn\n\n{s['linkedin']}\n\n### X\n\n{s['x']}\n\n### Short video / text-only storyboard\n\n"+'\n'.join(f'{i*5:02d}–{(i+1)*5:02d}s — {t}' for i,t in enumerate(s['shorts']))+"\n\n### 5-slide carousel\n\n"+'\n'.join(f'{i+1}. {t}' for i,t in enumerate(s['carousel']))+'\n\n')
# typographic carousel PDF sample for linked evidence
c=canvas.Canvas(str(outputs/'second_use_carousel.pdf'),pagesize=(960,540),pageCompression=1)
c.setTitle('SECOND USE — Five slide LinkedIn editorial carousel')
slides=stories[0]['carousel']
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
root='/usr/share/fonts/truetype/liberation'
pdfmetrics.registerFont(TTFont('LIBS',root+'/LiberationSerif-Regular.ttf'))
pdfmetrics.registerFont(TTFont('LIBS-B',root+'/LiberationSerif-Bold.ttf'))
pdfmetrics.registerFont(TTFont('LIB',root+'/LiberationSans-Regular.ttf'))
for i,slide in enumerate(slides):
    c.setFillColorRGB(.070,.13,.1) if i in (0,4) else c.setFillColorRGB(.95,.96,.9)
    c.rect(0,0,960,540,stroke=0,fill=1)
    dark=i in (0,4)
    c.setStrokeColorRGB(.78,.91,.65) if dark else c.setStrokeColorRGB(.46,.55,.47)
    c.line(49,490,911,490);c.line(49,59,911,59)
    c.setFillColorRGB(.82,.99,.62) if dark else c.setFillColorRGB(.14,.25,.2)
    c.setFont('LIB',11);c.drawString(51,506,'SECOND USE     /     HUMAN × TECHNOLOGY')
    c.drawRightString(908,506,f'0{i+1} / 05')
    c.drawString(50,38,'INDEPENDENT GENAIx WORK SAMPLE · SOURCE-LINKED EDITORIAL DRAFT')
    words=slide.split();lines=[];current='';max_width=815
    for word in words:
      test=(current+' '+word).strip()
      if pdfmetrics.stringWidth(test,'LIBS',59)>max_width and current:
        lines.append(current);current=word
      else:current=test
    if current:lines.append(current)
    c.setFillColorRGB(.97,.98,.93) if dark else c.setFillColorRGB(.10,.18,.14)
    for j,line in enumerate(lines):
      c.setFont('LIBS',59);c.drawString(51,390-j*75,line)
    if i==4:
      c.setFont('LIB',12);c.drawString(52,100,'Editorial interpretation based on GenAIx public positioning. No quantified outcomes claimed.')
    c.showPage()
c.save()
# vertical video frames in portrait with original kinetic-style typography, no audio
imgdir=outputs/'short_frames';imgdir.mkdir(exist_ok=True)
fontbig='/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf'
fontsmall='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
for i,line in enumerate(stories[0]['shorts']):
    im=Image.new('RGB',(720,1280),(16,30,23));draw=ImageDraw.Draw(im)
    draw.rounded_rectangle((40,38,680,1242),radius=3,outline=(80,123,92),width=2)
    draw.text((72,80),'SECOND USE  /  THE SECOND PROMPT',font=ImageFont.truetype(fontsmall,19),fill=(190,234,160))
    draw.line((72,137,648,137),fill=(80,120,90),width=2)
    words=line.split(); lines=[];curr=''; font=ImageFont.truetype(fontbig,79)
    for w in words:
        test=(curr+' '+w).strip()
        if draw.textbbox((0,0),test,font=font)[2]>550 and curr:
            lines.append(curr);curr=w
        else:curr=test
    if curr:lines.append(curr)
    text_h=100*len(lines)
    for j,t in enumerate(lines):
        draw.text((75,565-text_h//2+j*100),t,font=font,fill=(237,246,226) if j!=0 else (219,255,148))
    draw.text((72,1110),f'SCENE {i+1:02} / 05',font=ImageFont.truetype(fontsmall,20),fill=(162,196,155))
    draw.text((72,1165),'Editorial concept · no client outcomes stated',font=ImageFont.truetype(fontsmall,14),fill=(130,159,140))
    for j in range(5):draw.rounded_rectangle((72+j*117,1208,177+j*117,1214),radius=2,fill=(210,253,136) if j==i else (70,107,82))
    im.save(imgdir/f'frame{i:02}.png')
# hard cuts are intentional: concise text-first short without licensed music or unverified spoken quotes
subprocess.run(['ffmpeg','-y','-v','error','-framerate','1/5','-i',str(imgdir/'frame%02d.png'),'-vf','fps=12,format=yuv420p','-c:v','libx264','-preset','fast','-crf','26','-movflags','+faststart',str(outputs/'second_use_vertical_short.mp4')],check=True)
print('Generated carousel, video, calendar and copy deck')
