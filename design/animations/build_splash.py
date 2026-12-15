import re
css=open('/home/claude/pubby/src/ui/styles.css').read()
want='bg text accent btn-radius btn-font btn-case btn-ls font-body tile tile-ink tile-line'.split()
out=[]
for t in 'classic pub modern deco neon warehouse'.split():
    b=re.search(r'html\[data-theme="%s"\], \[data-theme-preview="%s"\] \{(.*?)\n\}'%(t,t),css,re.S).group(1)
    out.append('html[data-theme=%s]{%s}'%(t,''.join('--t-%s:%s;'%(n,re.search(r'--t-%s: (.*?);'%n,b).group(1)) for n in want)))
F=[('Fraunces','fraunces-latin-wght-normal','100 900'),('Figtree','figtree-latin-wght-normal','300 900'),('Bricolage Grotesque','bricolage-grotesque-latin-wght-normal','200 800'),('Josefin Sans','josefin-sans-latin-wght-normal','100 700'),('Alfa Slab One','alfa-slab-one-latin-400-normal','400'),('Limelight','limelight-latin-400-normal','400'),('Righteous','righteous-latin-400-normal','400'),('Outfit','outfit-latin-wght-normal','100 900'),('Archivo Black','archivo-black-latin-400-normal','400'),('Space Grotesk','space-grotesk-latin-wght-normal','300 700'),('Slap','slap','400')]
ff='\n'.join(f"@font-face{{font-family:'{a}';font-weight:{w};src:url(fonts/{f}.woff2)}}" for a,f,w in F)
open('index.html','w').write(open('src.html').read().replace('@FONTS@',ff).replace('@THEMES@','\n'.join(out)))
