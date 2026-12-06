const es0=words('cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciséis|diecisiete|dieciocho|diecinueve|veinte|veintiuno|veintidós|veintitrés|veinticuatro|veinticinco|veintiséis|veintisiete|veintiocho|veintinueve');
const es=n=>n<30?es0[n]:words('treinta|cuarenta|cincuenta')[Math.floor(n/10)-3]+(n%10?' y '+es0[n%10]:'');
const eh=h=>h===1?'la una':'las '+es(h);
CL.es=(h,m)=>[fmt(eh(h)+(m?' y '+es(m):'')),...(m===15?[fmt(eh(h)+' y cuarto')]:m===30?[fmt(eh(h)+' y media')]:m>30?[fmt(eh(N(h))+' menos '+(m===45?'cuarto':es(60-m)))]:[])];
const pt0=words('zero|um|dois|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|quinze');
pt0.push('dez'+'esseis','dez'+'essete','dezoito','dezenove');
const pt=number(pt0,words('vinte|trinta|quarenta|cinquenta'),' e ');
const ph=h=>h===1?'uma hora':h===2?'duas horas':pt(h)+' horas';
CL['pt-BR']=(h,m)=>[fmt(ph(h)+(m?' e '+pt(m):'')),...(m===30?[fmt(ph(h)+' e meia')]:m>30?[fmt(pt(60-m)+' para '+(N(h)===1?'a uma':N(h)===2?'as duas':'as '+pt(N(h))))]:[])];