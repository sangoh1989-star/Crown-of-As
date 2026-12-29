cd /tmp/claude-0/s/416072799964/scratchpad/cr; cat folio.css folio2.css folio3.css > new/folio.css; cp /home/user/crown-of-as/world-content.js new/; cp /home/user/crown-of-as/{game,campaign,legacy}.js new/; python3 - <<'P'
import re
s=open('/home/user/crown-of-as/index.html').read()
s=re.sub(r'\s*<link rel="preconnect"[^>]*>','',s); s=re.sub(r'\s*<link\s+rel="stylesheet"\s+href="https://cdn[^>]*>','',s)
s=re.sub(r'(<link rel="stylesheet" href="style.css[^>]*>)',r'\1\n    <link rel="stylesheet" href="folio.css?v=1" />',s); open('new/index.html','w').write(s)
c=open('/home/user/crown-of-as/style.css').read(); i=c.index("@font-face {\n  font-family: 'Jeonju_gakR'"); j=c.index(":root {\n  /* 콜드 애쉬"); open('new/style.css','w').write(c[:i]+c[j:])
P
