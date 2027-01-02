from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER,TA_RIGHT
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,HRFlowable
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pathlib import Path
OUT=Path('/mnt/data/Sara_Abia_Resume_GenAIx.pdf')
fonts='/usr/share/fonts/truetype/liberation'
for n,f in [('LibSerif','LiberationSerif-Regular.ttf'),('LibSerif-Bold','LiberationSerif-Bold.ttf'),('LibSerif-Italic','LiberationSerif-Italic.ttf'),('LibSerif-BoldItalic','LiberationSerif-BoldItalic.ttf')]:pdfmetrics.registerFont(TTFont(n,str(Path(fonts)/f)))
pdfmetrics.registerFontFamily('LibSerif',normal='LibSerif',bold='LibSerif-Bold',italic='LibSerif-Italic',boldItalic='LibSerif-BoldItalic')
W=letter[0]-79
D=SimpleDocTemplate(str(OUT),pagesize=letter,leftMargin=39.5,rightMargin=39.5,topMargin=27,bottomMargin=25,title='Sara Abia — GenAIx Content & Growth Internship',author='Sara Abia')
def st(n,**kw):return ParagraphStyle(n,fontName=kw.pop('fontName','LibSerif'),textColor=colors.HexColor('#151515'),**kw)
S={'name':st('name',fontName='LibSerif-Bold',fontSize=19,leading=22,alignment=TA_CENTER),
'contact':st('contact',fontSize=8.65,leading=11,alignment=TA_CENTER),
'rolelink':st('rolelink',fontName='LibSerif-Bold',fontSize=9,leading=11.5,alignment=TA_CENTER),
'sec':st('sec',fontName='LibSerif-Bold',fontSize=10.5,leading=12),
'org':st('org',fontName='LibSerif-Bold',fontSize=9.75,leading=10.8),
'date':st('date',fontSize=9,leading=10.5,alignment=TA_RIGHT),
'role':st('role',fontName='LibSerif-Italic',fontSize=9.2,leading=11),
'body':st('body',fontSize=9.15,leading=11),
'bul':st('bul',fontSize=9.05,leading=10.95,leftIndent=11,firstLineIndent=-8,spaceAfter=1.6)}
P=[]
def para(text,kind='body'):P.append(Paragraph(text,S[kind]))
def sec(title):P.append(Spacer(1,8));para(title,'sec');P.append(HRFlowable(width='100%',thickness=.7,color=colors.black,spaceBefore=0,spaceAfter=5))
def org(name,loc,role=''):
    t=Table([[Paragraph(name,S['org']),Paragraph(loc,S['date'])]],colWidths=[W*.72,W*.28]);t.setStyle(TableStyle([('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0),('TOPPADDING',(0,0),(-1,-1),0),('BOTTOMPADDING',(0,0),(-1,-1),0),('VALIGN',(0,0),(-1,-1),'TOP')]));P.append(t)
    if role:para(role,'role')
def bul(text):para('•  '+text,'bul')
para('SARA ABIA','name')
para('Los Angeles, CA · +1 (323) 392-1784 · abia@usc.edu · saraabia.com · github.com/saraabia','contact')
para('Built for this role: <link href="https://saraabia.com/second-use/" color="#214030">saraabia.com/second-use/</link>','rolelink')
sec('EDUCATION')
org('University of Southern California, Annenberg School for Communication','Los Angeles, CA')
para('<i>Master of Science, Digital Social Media</i> · Expected May 2027 · GPA 3.7/4.0. Coursework: Consumer Behavior, AdTech Innovations &amp; AI Trends, Business Analytics (Marshall).')
P.append(Spacer(1,3));org('University of Warwick','Coventry, United Kingdom')
para('<i>Bachelor of Science (Honours), Data Science.</i> Dissertation: Person Re-Identification in Videos (YOLOv7, Kalman filters, ResNet18/PyTorch).')
sec('PROFESSIONAL EXPERIENCE')
org('USC × Marimix Consumer Brand Campaign','Los Angeles, CA','Analytics &amp; Insights Lead · Jan–Apr 2026')
bul('Led performance analysis for a <b>$4,000, 14-week</b> paid Reddit and Instacart campaign and email program, connecting creative tests to campaign reporting.')
bul('Analyzed A/B creative performance; identified the creative responsible for <b>56% of Reddit delivery</b> and tracked <b>40.43% email opens</b>. Created campaign assets in Canva.')
org('Riad Deux Palmiers, Boutique Property','Marrakech, Morocco','Operations Lead · Sep 2020–Sep 2024')
bul('Managed recurring guest communications and on-site coordination for <b>300+ international guests</b>, balancing service quality and daily execution.')
bul('Built a <b>Python + Claude API content engine</b> that identifies themes in guest reviews, plans posting around booking lead times and adjusts language by month.')
org('Goldman Sachs','London, United Kingdom','Spring Intern, Engineering Division · Apr 2022')
bul('Mapped <b>5 personas and 12 user journeys</b> for an expense-tracking concept; the presentation won <b>Best Design</b>.')
org('OCP Group','Morocco','Machine Learning Research Intern · Sep–Nov 2021')
bul('Built machine-learning models for weather forecasting as part of a joint research project with MIT.')
sec('SELECTED PROJECTS')
org('SECOND USE — Behavioral content laboratory for GenAIx','saraabia.com/second-use/')
bul('Built a working <b>research-to-content studio</b>: six evidence-backed AI-adoption narratives become editable LinkedIn posts, X copy, short-video captions and 5-slide carousels.')
bul('Created a <b>12-asset, four-week publishing plan</b>, an event recap workflow that requires a cited source, evidence warnings, downloadable copy and a 25-second original short. <b>15 automated tests passed</b>.')
org('Additional work','')
bul('<b>Found in LA:</b> published an immersive restaurant story using 3D scan, 360-degree video and an AR menu. <b>Second Launch:</b> studied 8,743 Hacker News AI product launches to identify when a second attempt works.')
sec('LEADERSHIP')
para('<b>Warwick Finance Societies</b> (2023–2024): co-ran eight panels with 30+ speakers and 500+ attendees. <b>Warwick Luxury &amp; Retail Society</b> (2022): secured six brand partnerships from 12 outreach conversations.')
sec('SKILLS')
para('<b>Content:</b> LinkedIn/X editorial writing, research-backed social copy, content calendars, short-video storyboarding, creative testing, Canva, Figma. <b>Tools:</b> Python, SQL, JavaScript, Claude API, n8n, LangGraph, Excel, Tableau, A/B testing. <b>Languages:</b> English, French, Arabic.')
D.build(P)
print(OUT)
