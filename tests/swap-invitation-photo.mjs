import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const me = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";
const id = "00000000-0000-0000-0000-000000000003";
await db.exec(`
 CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE SCHEMA storage;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 CREATE TABLE storage.objects(bucket_id text,name text);
 CREATE TABLE public.swap_deals(id uuid,proposer_id uuid,status text,offered_photo text);
 CREATE FUNCTION public.propose_swap(uuid,text,text,integer,text,uuid,uuid) RETURNS uuid LANGUAGE plpgsql AS $$
 BEGIN
  IF $1 IS NULL THEN RAISE EXCEPTION 'Existing proposal checks rejected this car'; END IF;
  INSERT INTO public.swap_deals VALUES ('${id}',auth.uid(),'pending',NULL);
  RETURN '${id}'::uuid;
 END $$;
 INSERT INTO storage.objects VALUES ('user-media','${me}/car.jpg'),('user-media','${other}/car.jpg');
 INSERT INTO public.swap_deals VALUES ('00000000-0000-0000-0000-000000000004','${me}','completed','settled.jpg');
 GRANT USAGE ON SCHEMA public,auth TO anon,authenticated;
`);
await db.exec(await readFile("drizzle/migrations/0086_swap_invitation_photo.sql", "utf8"));
await db.exec(`SELECT set_config('request.jwt.claim.sub','${me}',false); SET ROLE authenticated;`);
const call = (photo, target = id) => db.query("SELECT public.propose_swap_with_photo($1::uuid,'2015 Ford Fiesta','98000 miles. Full MOT.',0,'Hello',$2)", [target, photo]);
await call(`https://app.example/storage/v1/object/public/user-media/${me}/car.jpg`);
await db.exec("RESET ROLE");
assert.equal((await db.query("SELECT offered_photo FROM swap_deals WHERE id=$1", [id])).rows[0]?.offered_photo, `https://app.example/storage/v1/object/public/user-media/${me}/car.jpg`);
assert.equal((await db.query("SELECT offered_photo FROM swap_deals WHERE status='completed'")).rows[0]?.offered_photo, "settled.jpg");
await db.exec("SET ROLE authenticated");
await assert.rejects(call(`https://app.example/storage/v1/object/public/user-media/${other}/car.jpg`), /Choose a photo you uploaded/);
await assert.rejects(call(`https://app.example/storage/v1/object/public/user-media/${me}/missing.jpg`), /no longer available/);
await assert.rejects(call(null, null), /Existing proposal checks rejected/);
await db.exec("RESET ROLE; SET ROLE anon");
await assert.rejects(call(null), /permission denied/);
await db.close();
console.log("Swap invitation photos: owned upload accepted; other/missing uploads and anon rejected; proposal checks retained; completed deals unchanged.");