from kit import *
def build():
    a = Area('_test', lm=512, spp=(48, 32, 64))
    a.b(6, .1, 6, 'floor', 0xffffff, 0, -.1, 0)
    a.add(wall(6, 2.6, .1, [(1, .0, 3, 2.1), (4, .9, 5.2, 2)]), 'plaster', 0xf4ead8, (-3, 0, 3))
    a.add(wall(6, 2.6, .1), 'plaster', 0xf4ead8, (-3, 0, -3)); a.add(wall(6, 2.6, .1), 'plaster', 0x88b4d8, (-3, 0, 3), ry=90)
    a.b(6, .1, 6, 'plaster', 0xffffff, 0, 2.6, 0)
    a.b(1.6, .4, .8, 'wood', 0xc98a50, 0, 0, 0, r=.03); a.b(.5, .16, .5, 'fabric', 0xe06060, .3, .4, 0, r=.07, s=3, puff=.04)
    a.c(.2, .5, 'plain', 0xf0f0f0, -1.5, 0, -1, bev=.02); a.add(sphere(.3), 'plain', 0x60c080, (1.6, .3, -1)); a.add(torus(.3, .05), 'metal', 0xd0b060, (1.6, .8, 1))
    a.add(tube(bez((-2, 0, -2), (-2, 2, -2), (0, 2, -2)), .03), 'metal', 0x404040); a.add(sphere(.1), 'emit', 0xffc070, (0, 2, -2), em=8)
    a.light(0, 1.9, -2, 0xffc070, 30); a.probe(-2.5, 2.5, -2.5, 2.5); return a
