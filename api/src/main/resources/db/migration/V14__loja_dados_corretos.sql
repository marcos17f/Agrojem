-- Corrige telefone/WhatsApp e horário do seed (V2) com os dados confirmados pela loja.
-- Só mexe se a loja ainda estiver com o valor original do seed: se alguém já editou no painel, não sobrescreve.
UPDATE loja
   SET whatsapp          = '5589981350004',
       telefone_exibicao = '(89) 98135-0004',
       horario           = '[{"dias":"Segunda a sexta","horas":"07:30 – 12:00 e 13:30 – 17:00"},{"dias":"Sábado","horas":"08:00 – 12:00"}]'::jsonb,
       versao            = versao + 1,
       atualizado_em     = now()
 WHERE id = 1
   AND whatsapp = '5586981640402';
