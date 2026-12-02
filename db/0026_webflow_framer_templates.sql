-- 0026: three catalogue templates with layout-sized limits for Webflow/Framer builds.
-- Run in the SQL Editor after 0025. Safe to re-run.
insert into public.templates (id, slug, name, description) values
  ('00000000-0000-4000-8000-000000000005', 'saas-landing', 'SaaS landing page', 'Hero, proof, three features and FAQ, sized for a typical layout.'),
  ('00000000-0000-4000-8000-000000000006', 'five-page-site', '5-page website', 'Home, about, services, work and contact with tight limits.'),
  ('00000000-0000-4000-8000-000000000007', 'studio-portfolio', 'Studio portfolio', 'Positioning line and case studies with images.')
on conflict (id) do update set slug = excluded.slug, name = excluded.name, description = excluded.description;

insert into public.template_sections (id, template_id, title, description, order_index) values
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000005', 'Hero', 'The first screen.', 1),
  ('00000000-0000-4000-8000-000000000111', '00000000-0000-4000-8000-000000000005', 'Proof', 'Logos and short quotes.', 2),
  ('00000000-0000-4000-8000-000000000112', '00000000-0000-4000-8000-000000000005', 'Features', 'Three core benefits.', 3),
  ('00000000-0000-4000-8000-000000000113', '00000000-0000-4000-8000-000000000005', 'FAQ', 'Common questions.', 4),
  ('00000000-0000-4000-8000-000000000114', '00000000-0000-4000-8000-000000000006', 'Home', 'The first thing people see.', 1),
  ('00000000-0000-4000-8000-000000000115', '00000000-0000-4000-8000-000000000006', 'About', 'Who you are.', 2),
  ('00000000-0000-4000-8000-000000000116', '00000000-0000-4000-8000-000000000006', 'Services', 'What you offer.', 3),
  ('00000000-0000-4000-8000-000000000117', '00000000-0000-4000-8000-000000000006', 'Work', 'Recent projects.', 4),
  ('00000000-0000-4000-8000-000000000118', '00000000-0000-4000-8000-000000000006', 'Contact', 'How people reach you.', 5),
  ('00000000-0000-4000-8000-000000000119', '00000000-0000-4000-8000-000000000007', 'Statement', 'How the studio is positioned.', 1),
  ('00000000-0000-4000-8000-000000000120', '00000000-0000-4000-8000-000000000007', 'Case studies', 'Selected projects.', 2)
on conflict (id) do update set template_id = excluded.template_id, title = excluded.title,
  description = excluded.description, order_index = excluded.order_index;

insert into public.template_fields
  (id, section_id, label, help_text, field_type, is_required, char_limit, allowed_mime, order_index) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000110', 'Headline', 'One short line about the product.', 'text', true, 45, null, 1),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000110', 'Subtitle', 'Who it is for and what it does.', 'textarea', true, 110, null, 2),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000110', 'Button text', 'For example: Start free trial.', 'text', true, 20, null, 3),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000110', 'Product screenshot', 'A clear screenshot of the product.', 'image', false, null, array['image/jpeg','image/png','image/webp'], 4),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000111', 'Customer logos', 'SVG or PNG on a transparent background.', 'file', false, null, array['image/svg+xml','image/png'], 1),
  ('00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000111', 'Quote 1', 'A short quote and who said it.', 'textarea', false, 140, null, 2),
  ('00000000-0000-4000-8000-000000000307', '00000000-0000-4000-8000-000000000111', 'Quote 2', 'A short quote and who said it.', 'textarea', false, 140, null, 3),
  ('00000000-0000-4000-8000-000000000308', '00000000-0000-4000-8000-000000000112', 'Feature 1 title', null, 'text', true, 35, null, 1),
  ('00000000-0000-4000-8000-000000000309', '00000000-0000-4000-8000-000000000112', 'Feature 1 text', null, 'textarea', true, 160, null, 2),
  ('00000000-0000-4000-8000-000000000310', '00000000-0000-4000-8000-000000000112', 'Feature 2 title', null, 'text', true, 35, null, 3),
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000112', 'Feature 2 text', null, 'textarea', true, 160, null, 4),
  ('00000000-0000-4000-8000-000000000312', '00000000-0000-4000-8000-000000000112', 'Feature 3 title', null, 'text', true, 35, null, 5),
  ('00000000-0000-4000-8000-000000000313', '00000000-0000-4000-8000-000000000112', 'Feature 3 text', null, 'textarea', true, 160, null, 6),
  ('00000000-0000-4000-8000-000000000314', '00000000-0000-4000-8000-000000000113', 'Questions and answers', 'Up to four, one answer per question.', 'textarea', false, 900, null, 1),
  ('00000000-0000-4000-8000-000000000315', '00000000-0000-4000-8000-000000000114', 'Headline', 'One line about what you do.', 'text', true, 60, null, 1),
  ('00000000-0000-4000-8000-000000000316', '00000000-0000-4000-8000-000000000114', 'Intro', 'Two sentences under the headline.', 'textarea', true, 160, null, 2),
  ('00000000-0000-4000-8000-000000000317', '00000000-0000-4000-8000-000000000115', 'Mission', 'Why you do this.', 'textarea', true, 200, null, 1),
  ('00000000-0000-4000-8000-000000000318', '00000000-0000-4000-8000-000000000115', 'Story', 'A short history.', 'textarea', false, 500, null, 2),
  ('00000000-0000-4000-8000-000000000319', '00000000-0000-4000-8000-000000000115', 'Team photos', null, 'image', false, null, array['image/jpeg','image/png','image/webp','image/heic'], 3),
  ('00000000-0000-4000-8000-000000000320', '00000000-0000-4000-8000-000000000116', 'Services', 'One per line: name, then one sentence.', 'textarea', true, 800, null, 1),
  ('00000000-0000-4000-8000-000000000321', '00000000-0000-4000-8000-000000000117', 'Project summaries', 'Client, what you did, result.', 'textarea', false, 800, null, 1),
  ('00000000-0000-4000-8000-000000000322', '00000000-0000-4000-8000-000000000117', 'Project images', null, 'image', false, null, array['image/jpeg','image/png','image/webp','image/heic'], 2),
  ('00000000-0000-4000-8000-000000000323', '00000000-0000-4000-8000-000000000118', 'Address, phone and email', null, 'textarea', true, 300, null, 1),
  ('00000000-0000-4000-8000-000000000324', '00000000-0000-4000-8000-000000000118', 'Social links', 'One link per line.', 'textarea', false, 300, null, 2),
  ('00000000-0000-4000-8000-000000000325', '00000000-0000-4000-8000-000000000119', 'Positioning line', 'One sentence about the studio.', 'text', true, 80, null, 1),
  ('00000000-0000-4000-8000-000000000326', '00000000-0000-4000-8000-000000000120', 'Case study summaries', 'Client, your role, a 180-character summary each.', 'textarea', true, 900, null, 1),
  ('00000000-0000-4000-8000-000000000327', '00000000-0000-4000-8000-000000000120', 'Case study images', null, 'image', false, null, array['image/jpeg','image/png','image/webp','image/heic'], 2)
on conflict (id) do update set section_id = excluded.section_id, label = excluded.label, help_text = excluded.help_text,
  field_type = excluded.field_type, is_required = excluded.is_required, char_limit = excluded.char_limit,
  allowed_mime = excluded.allowed_mime, order_index = excluded.order_index;
