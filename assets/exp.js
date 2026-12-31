/* Homepage headline test: A = "Every pet deserves an identity." (static), B = rotating pet name.
   Runs in <head> before the page paints, so there is no layout shift. ?hero=a or ?hero=b forces one. */
(function(){var v='a';try{var q=new URLSearchParams(location.search).get('hero');v=localStorage.getItem('ipi-hero');if(q==='a'||q==='b'){v=q}else if(v!=='a'&&v!=='b'){v=Math.random()<0.5?'a':'b'}localStorage.setItem('ipi-hero',v)}catch(e){}document.documentElement.setAttribute('data-hero',v);window.ipiHero=v})();
