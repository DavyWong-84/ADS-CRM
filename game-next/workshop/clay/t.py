import bpy,time
bpy.ops.wm.read_factory_settings(use_empty=False)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=16; s.render.resolution_x=s.render.resolution_y=256; s.cycles.use_denoising=True
print(bpy.app.version, [d for d in dir(bpy.context.view_layer) if 'denois' in d], s.view_settings.view_transform)
t=time.time(); s.render.filepath='/tmp/claude-0/s/131350770848/scratchpad/clay/t.png'; bpy.ops.render.render(write_still=True); print('sec',time.time()-t)
