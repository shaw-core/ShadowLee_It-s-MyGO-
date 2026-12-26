from props import *
def build():
    a = Area('xprops', lm=2048, spp=(32, 24, 48), sun=(-6, 10, 12)); a.b(16, .1, 12, 'floor', 0xffffff, 0, -.1, 0)
    I = [sofa(), pouf(), bed(), chair(), table(1.4, .8), round_table(), cabinet(.9, .9, .4), shelf(.9, 1.5, .28, 4, fill=lambda g, i, y, w: small_stuff(g, y, -w / 2, w / 2)), fridge(), kitchen(), monstera(), plant_pot(), toilet(), tub(), vanity(), gaming_chair(), ringlight(), mic(), floor_lamp(), tv(), monitor(), washer(), boxes_pile(), shoes(), umbrella_stand(), plush_panda(), critter('bear'), critter('cat', 0xf0a050, 0xe84a5a, 'cap'), critter('rabbit', 0xfff4f0, 0x5ab0a0, 'bag'), critter('sheep', 0x8a6a5a, 0xf0c040), critter('shiba', 0xe89a4a, 0x3a5a9a, 'apron'), critter('frog', 0x6ab85a, 0xf08a3a), critter('penguin', 0x3a4a6a, 0xd84a4a, 'scarf'), door(), window(1.2, 1.2), tree(3, 1), hedge(1.2), curtain(1, 2)]
    x, z = -7, -4.6
    for g in I:
        P = np.concatenate([p['g'].P for p in g.parts]); w = P[:, 0].max() - P[:, 0].min(); 
        if x + w > 7.5: x = -7; z += 1.75
        a.add(g, None, at=(x - P[:, 0].min(), max(0, -P[:, 1].min()), z)); x += w + .3
    a.light(0, 4, 3, 0xffe0b0, 200, .3); return a
