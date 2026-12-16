-- V6/V7 gravaram o slug e o nome do arquivo de foto com um travessão "–" (não ASCII) em vez de hífen.
-- O slug com esse caractere quebra a rota estática do site (Next.js gera o arquivo com um byte e o
-- navegador pede com outro), então o Google via 404 em dois produtos que estão no sitemap.
UPDATE produto SET slug = 'rotor-pro-sport-1-aco-inox' WHERE slug = 'rotor-pro-sport-1-–-aco-inox';
UPDATE produto SET slug = 'rotor-pro-sport-1-plastico' WHERE slug = 'rotor-pro-sport-1-–-plastico';

UPDATE produto_foto SET
    url = '/img/irr-rotor-pro-sport-1-aco-inox.webp',
    alt = 'Rotor PRO Sport 1 - ACO Inox - Krain'
WHERE url = '/img/irr-rotor-pro-sport-1-–-aco-inox.webp';

UPDATE produto_foto SET
    url = '/img/irr-rotor-pro-sport-1-plastico.webp',
    alt = 'Rotor PRO Sport 1 - Plastico - Krain'
WHERE url = '/img/irr-rotor-pro-sport-1-–-plastico.webp';
