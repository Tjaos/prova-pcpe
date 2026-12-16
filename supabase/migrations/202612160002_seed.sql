insert into public.exams (name, year, source_url, source_version)
values (
  'Concurso da Policia Civil de Pernambuco',
  2026,
  'https://www.cebraspe.org.br/concursos/pc_pe_26',
  'Edital consolidado; retificacao divulgada pelo Edital 3 - PCPE, de 9 de novembro de 2026'
) on conflict do nothing;

insert into public.subjects(name, slug, sort_order) values
('Direito Constitucional','direito-constitucional',1),
('Direito Administrativo','direito-administrativo',2),
('Direito Penal','direito-penal',3),
('Direito Processual Penal','direito-processual-penal',4),
('Legislacao Penal Extravagante','legislacao-penal-extravagante',5),
('Legislacao Estadual','legislacao-estadual',6),
('Medicina Legal','medicina-legal',7),
('Criminologia','criminologia',8),
('Direito Civil e Empresarial','direito-civil-eempresarial',9),
('Direitos Humanos','direitos-humanos',10),
('Direito Tributario','direito-tributario',11),
('Direito Ambiental','direito-ambiental',12),
('Lingua Portuguesa','lingua-portuguesa',13),
('Informatica','informatica',14),
('Raciocinio Logico','raciocinio-logico',15),
('Contabilidade Geral','contabilidade-geral',16),
('Estatistica','estatistica',17)
on conflict(slug) do update set name=excluded.name;
