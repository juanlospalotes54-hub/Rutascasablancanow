CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL DEFAULT '' CHECK (char_length(nombre) <= 100),
  fecha_nacimiento date CHECK (fecha_nacimiento IS NULL OR (fecha_nacimiento > '1900-01-01' AND fecha_nacimiento <= current_date)),
  nacionalidad text NOT NULL DEFAULT '' CHECK (char_length(nacionalidad) <= 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver mi perfil" ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Editar mi perfil" ON public.profiles FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE fn date;
BEGIN
  BEGIN fn := (NEW.raw_user_meta_data->>'fecha_nacimiento')::date;
  EXCEPTION WHEN others THEN fn := NULL; END;
  IF fn IS NOT NULL AND (fn <= '1900-01-01' OR fn > current_date) THEN fn := NULL; END IF;
  INSERT INTO public.profiles (id, nombre, fecha_nacimiento, nacionalidad)
  VALUES (NEW.id,
    left(coalesce(NEW.raw_user_meta_data->>'nombre', ''), 100),
    fn,
    left(coalesce(NEW.raw_user_meta_data->>'nacionalidad', ''), 60));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id) SELECT id FROM auth.users ON CONFLICT DO NOTHING;