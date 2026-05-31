SELECT acr.id_anim_ctrl_retorno, 
       acr.cod_unid_oper, 
       acr.cod_setor_orig_retorno, 
       sto.nom_setor as nom_setor_orig_retorno,
       acr.cod_prof_orig_retorno, 
       vor.nom_parceiro as nom_prof_orig_retorno,
       acr.ind_tipo_retorno, 
       case
          when acr.ind_tipo_retorno = '1' then 'Vacina'  
          when acr.ind_tipo_retorno = '2' then 'Banho'
          when acr.ind_tipo_retorno = '3' then 'Tosa'          
          when acr.ind_tipo_retorno = '4' then 'Consulta'
          when acr.ind_tipo_retorno = '5' then 'Cirurgia'
          when acr.ind_tipo_retorno = '6' then 'Exame'
          else 'Indefinido'                             
       end as desc_tipo_retorno,
       acr.ind_compareceu, 
       case
          when acr.ind_compareceu = '0' then 'Pendente'  
          when acr.ind_compareceu = '1' then 'Agendado'
          when acr.ind_compareceu = '2' then 'Expurgado'          
          when acr.ind_compareceu = '3' then 'Notificado'
          when acr.ind_compareceu = '4' then 'Agendado'
          when acr.ind_compareceu = '5' then 'Confirmado'
          when acr.ind_compareceu = '6' then 'Cancelado'
          when acr.ind_compareceu = '7' then 'Faltou'          
          else 'Indefinido'                             
       end as desc_situacao,
       acr.dat_atendimento, 
       acr.obs_retorno, 
       acr.dat_retorno, 
       ani.cod_proprietario,
       res.nom_parceiro as nom_proprietario,
       
       -- CONTATOS DO PROPRIETÁRIO (Substituir campos se o banco der erro de coluna)
       res.txt_telefone1 as telefone1,
       res.txt_telefone2 as telefone2,
       res.txt_email as email,
       
       acr.cod_animal, 
       ani.nom_animal,
       ani.cod_especie,
       esp.nom_especie,
       ani.cod_raca,
       rac.nom_raca,
       acr.dth_sistema, 
       acr.cod_atividade_orig, 
       acr.id_reserva, 
       acr.fkcod_profis_selec, 
       acr.fkcod_mot_rejeicao, 
       acr.fkcod_mot_cancelamento, 
       acr.hor_retorno
  FROM anim_ctrl_retorno acr
       INNER JOIN animal ani ON acr.cod_animal = ani.cod_animal 
       INNER JOIN especie esp ON ani.cod_especie = esp.cod_especie 
       INNER JOIN raca rac ON ani.cod_raca = rac.cod_raca 
       INNER JOIN setor sto ON acr.cod_setor_orig_retorno = sto.cod_setor 
       INNER JOIN parceiro_neg vor ON acr.cod_prof_orig_retorno = vor.cod_parceiro       
       INNER JOIN parceiro_neg res ON ani.cod_proprietario = res.cod_parceiro       
 WHERE acr.dat_retorno >= '2025-05-01' -- FILTRO DE 12 MESES: captura preventivos vencidos de 2025 e a vencer de 2026!
 ORDER BY acr.dat_retorno ASC






   