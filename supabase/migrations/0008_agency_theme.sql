alter table public.agencies
 add column background_colour text not null default '#F8F8F5'
   check (background_colour ~ '^#[a-fA-F0-9]{6}$'),
 add column heading_font text not null default 'dm-sans'
   check (heading_font in ('dm-sans','inter','montserrat','playfair','lora'));
