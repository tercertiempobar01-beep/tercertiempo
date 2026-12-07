-- ============================================================
-- TERCER TIEMPO · 02_catalogo_productos.sql
-- Catálogo de productos copiado de YOPLAY BEER: nombre, precios,
-- categoría, descripción, unidad, mínimos e imagen.
-- El inventario empieza en CERO (cantidad = 0, stock = 0) y no se
-- copian movimientos, ventas, jornadas, usuarios ni perfiles.
-- Las imágenes se copiaron al bucket "productos" de este proyecto.
-- Se conservan los mismos id para mantener el orden del catálogo.
-- ============================================================

begin;

insert into public.productos
  (id, nombre, precio, cantidad, cantidad_minima, activo, descripcion, categoria, unidad,
   precio_compra, precio_venta, stock, stock_minimo, imagen_url)
overriding system value
values
  (8, 'Costeñita', 0.00, 0, 152, true, 'Botella 175 ml', 'Cervezas', '152', 1845, 2800, 0, 0, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789091214497-e01a4ad1-06c5-49d8-bb32-2f8ee7786252.webp'),
  (10, 'Maní', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 2000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441182175-809030b2-f2e6-4d40-bdab-f87e5c17f509.jpg'),
  (11, 'Postobón 1,5 L', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 6000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441633998-9bf21a20-36de-4f53-b807-1bf538aed4a3.webp'),
  (12, 'Aguardiente Antioqueño 375 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 45000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415393528-82f0aa88-1268-4107-a786-c3325aebf294.webp'),
  (13, 'Cola & Pola Lata', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 4000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417569830-3a9d25bb-bda9-422f-87cb-87359217d2d5.jpg'),
  (14, 'Aguila Light', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415526650-e7a75cbc-bd50-4db8-bb13-563a2bdea3cc.webp'),
  (15, 'Jugo Hit', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419355548-f3118077-414f-4596-ada8-1ac825a3f46f.jpg'),
  (16, 'Gatorade', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419083437-271b6ae5-39e1-4514-ac19-4a1d716e1403.jpg'),
  (17, 'Aguila Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415053630-68b540bc-4102-4878-9e51-652e83390f41.webp'),
  (18, 'Soda', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441870410-bb479076-9b7d-492b-a6c8-3c7e2a6988ff.webp'),
  (19, 'Cerveza Stella Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416542407-f79d039f-204d-4c15-8bde-dc75a3899366.webp'),
  (20, 'BonBonBun', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 1000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416169547-da92adc2-bccf-46ad-9f88-e79ca4ce041a.png'),
  (21, 'Vive 100', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 4000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441941785-63831198-5847-4cde-9d3c-1c2090007928.webp'),
  (22, 'Detodito', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789418980892-32919c1e-2a88-46d5-84cd-284b1409427a.webp'),
  (23, 'Lucky Azul x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419397026-cc2f553e-5dc3-4e58-9afe-ff60bac78b64.jpg'),
  (24, 'Coca-Cola 350 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416868864-77942ab9-8051-484b-859c-cade38c46376.png'),
  (25, 'Aguila Light Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415832250-66838395-e428-4cf6-b22d-2d8182bb333b.png'),
  (26, 'Aguardiente Néctar 750 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 75000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415484971-8abad839-51e1-48bd-83e2-a24487aa896d.png'),
  (27, 'Cerveza Redd''s Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416486641-8db45dcd-82ea-41bf-831c-d0b5def5e746.png'),
  (28, 'Trident x 1', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441835471-c480b941-2ca0-495c-b454-b41b7d44d19c.webp'),
  (29, 'Bacana Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416111353-60cceaf7-9dbe-46b6-b8ef-93da83ea6590.jpg'),
  (30, 'Lucky Morado x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419425087-8cdc3ed9-ffe9-4581-a99d-3d69512bfa8b.jpg'),
  (31, 'Pony Malta Botella', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441605732-93fd36ea-6047-4a7e-bfe9-baf263a98671.jpg'),
  (32, 'Central Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 2500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416199766-dd407a3e-e26f-4e5a-800c-487985dc233a.webp'),
  (33, 'Agua 300 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3000, 0, 5, null),
  (34, 'Cerveza Poker', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416423298-3f008766-e748-42af-8da9-401b6059fc5a.jpg'),
  (35, 'Lucky Verde x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419504459-cc2e176f-f642-4b62-987e-07a509c2b102.jpg'),
  (36, 'Lucky Rojo x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419476626-3686a3e5-9df6-4a23-b587-361ff419dff2.jpg'),
  (37, 'Smirnoff Verde 275 cc', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 15000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441749628-9fc5c307-85e3-411a-b7cb-9cdd08fee3cb.webp'),
  (38, 'Club Dorada', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416656705-0db46227-0785-48f2-8a20-8a7b1ce8df14.png'),
  (39, 'Mustang x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441473081-0c2d1331-4d65-477b-aded-783be2eedcf5.webp'),
  (40, 'Poker Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 4500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441539626-fab61bbd-d220-40bf-bf25-10dc831be7f0.webp'),
  (41, 'Cheetos', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416591057-0309613b-55cc-416f-a4c4-0ea421c008af.jpg'),
  (42, 'Cerveza Costeña Negra', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 2500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416396412-338a8af3-3762-4581-9a21-825c79b723a6.webp'),
  (43, 'Corona Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417823431-653b72e5-34a8-483e-bd99-214b56a63095.jpg'),
  (44, 'Ron Medellín 375 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 45000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441720621-2065a062-b9a9-44bb-9b1f-8e4d9dbd5464.webp'),
  (45, 'Cola & Pola Botella', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417536561-f32259c8-8fea-4fc5-93be-3b8d35bd1161.jpg'),
  (46, 'Club Dorada Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416682501-ae50aacb-2217-41b9-aa75-38fead76533d.jpg'),
  (47, 'Mustang Blanco x Unidad', 0.00, 0, 5, true, null, 'Cigarrillos', 'unidad', 0, 1200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441419901-7f414af9-c2fd-43c3-8708-cd8e4990f1e7.png'),
  (48, 'Coca-Cola 1,5 L', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 8000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416798363-e0d1ddf7-2274-46d8-ab3f-8ab09fd68ac1.png'),
  (49, 'Coca-Cola 500 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417506113-1df5dc6a-b011-44d1-ae37-7f30fa87a2d6.jpg'),
  (50, 'Mentas', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441277191-c7015c4e-8690-4183-bf21-51fe54570439.jpg'),
  (51, 'Cubetazo Bacana', 0.00, 0, 5, true, null, 'Promociones', 'unidad', 0, 15000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789418809516-9c2814c7-1ada-4072-b18a-eaf87df67e6d.png'),
  (52, 'Trident x 5', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 2000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441916891-958a6bd9-7fb5-436b-aa70-0516297ace9b.jpg'),
  (53, 'Coca-Cola 400 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 4000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417288796-f4007984-8aa3-485b-8c63-1ea1f69de319.webp'),
  (54, 'Aguila', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 3200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789414999613-36738a49-0369-4151-a7f6-ab5690bc8e44.jpg'),
  (55, 'Promo Aguardiente Antioqueño', 0.00, 0, 5, true, null, 'Promociones', 'unidad', 0, 85000, 0, 5, null),
  (56, 'Heineken Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 6500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419302173-6cf8ee39-2c7c-443a-86ac-98b7889c26a6.jpg'),
  (57, 'Cerveza Coronita', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 5000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416371833-131e0e7c-0c1f-426f-82a7-db5ecedbfacd.png'),
  (58, 'Gaseosa Postobón 500 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 4000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419051839-0fb7f64d-ea73-447a-ba1c-95e821a2c585.webp'),
  (59, 'Papas', 0.00, 0, 5, true, null, 'Snacks y golosinas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441507932-246c7f23-0f22-4814-ab73-f42df1acb091.webp'),
  (60, 'Aguardiente Amarillo 375 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 50000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415151991-d5d534ce-8a5c-4f53-bc63-aa399efbdf0b.png'),
  (61, 'Postobón 350 ml', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441675295-3e62b8e0-5580-401a-b992-e11579271458.jpg'),
  (62, 'Electrolit', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 12000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419013113-f5addce0-5e13-4a41-a7d4-d49a7bffe9d7.jpg'),
  (63, 'Aguardiente Antioqueño 750 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 80000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415442001-0ac16667-efab-465b-a06f-04b029407aeb.webp'),
  (64, 'Cerveza Bacana', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 3200, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416240500-36cc6d87-eb97-486f-a8a0-e28f0fc534dd.jpeg'),
  (65, 'Gatorlit', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 6000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789419255144-bf8de3fb-461c-485b-a99b-bd5d5d93b490.webp'),
  (66, 'Aguardiente Amarillo 750 ml', 0.00, 0, 5, true, null, 'Licores', 'unidad', 0, 90000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789415357015-8c4418d2-b06a-4b8d-9b14-bec96955f215.webp'),
  (67, 'Cerveza Budweiser Lata', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 3500, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789416269623-2fb304a9-0aea-4c7f-a5ad-5dc87e2a42c1.webp'),
  (68, 'Speed', 0.00, 0, 5, true, null, 'Bebidas', 'unidad', 0, 3000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789441789082-4564e5e2-1d82-4747-bc2c-ce6a4bce903c.jpg'),
  (69, 'Corona', 0.00, 0, 5, true, null, 'Cervezas', 'unidad', 0, 6000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789417664938-a3bae859-7dfa-4393-a4e5-edb4b70c3279.png'),
  (70, 'Cubetazo Coronita', 0.00, 0, 5, true, null, 'Promociones', 'unidad', 0, 24000, 0, 5, 'https://ubtgdjahqbrfpfuzphiu.supabase.co/storage/v1/object/public/productos/productos/1789418942489-158d1be1-e811-464c-a86a-db22ce795d42.png');

-- Los próximos productos nuevos continúan después del último id copiado.
select setval(pg_get_serial_sequence('public.productos', 'id'), (select max(id) from public.productos));

commit;
