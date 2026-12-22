"""The bones, tendons and muscles that we take from BodyParts3D, which solver muscles drive each one, and which bone of the picture each bone follows.
Names are the English names of the atlas. Paired parts: the right one is used and mirrored. Record: docs/people-body/body-layers.md."""
# Hinge pairs of the solver (rummage/src/d3/body.rs); + is muscle 2 j, - is 2 j + 1. A limb is written for the right side; the left side adds LEFT.
SPINE_F, SPINE_S, SPINE_T, SH_F, SH_A, SH_R, ELBOW, PRON, WR_F, WR_T, INDEX, MIDDLE, THUMB = range(13)
HIP_F, HIP_A, HIP_R, KNEE, ANK_U, ANK_I = range(17, 23); NECK_F, NECK_T = 29, 30
P, M = 0, 1  # the muscle that makes the angle larger (P) or smaller (M)
# muscle name -> [(hinge, sign, weight)], region. side: a trunk muscle whose hinge sign changes on the other side.
def a(*x): return list(x)
MUSCLES = {
 # shoulder and arm
 'clavicular part of @ deltoid': a((SH_F, P, .7), (SH_A, P, .3)), 'acromial part of @ deltoid': a((SH_A, P, 1)), 'spinal part of @ deltoid': a((SH_F, M, .6), (SH_R, M, .4)),
 '@ supraspinatus': a((SH_A, P, 1)), '@ infraspinatus muscle': a((SH_R, M, 1)), '@ teres minor': a((SH_R, M, 1)), '@ teres major': a((SH_F, M, .5), (SH_A, M, .5)), '@ subscapularis': a((SH_R, P, 1)), '@ coracobrachialis': a((SH_F, P, .5), (SH_A, M, .5)),
 'clavicular part of @ pectoralis major': a((SH_F, P, .7), (SH_R, P, .3)), 'sternocostal part of @ pectoralis major': a((SH_A, M, .7), (SH_R, P, .3)), 'abdominal part of @ pectoralis major': a((SH_A, M, 1)), '@ pectoralis minor': [], '@ latissimus dorsi': a((SH_F, M, .5), (SH_A, M, .5)),
 '@ serratus anterior': a((SH_F, P, .5), (SH_A, P, .5)), 'descending part of @ trapezius': a((SH_A, P, .6), (NECK_F, M, .4)), 'transverse part of @ trapezius': a((SH_F, M, 1)), 'ascending part of @ trapezius': a((SH_A, P, 1)), '@ rhomboid major': a((SH_F, M, 1)), '@ rhomboid minor': a((SH_F, M, 1)), '@ levator scapulae': a((NECK_F, M, 1)),
 'long head of @ biceps brachii': a((ELBOW, P, 1)), 'short head of @ biceps brachii': a((ELBOW, P, 1)), '@ brachialis': a((ELBOW, P, 1)), '@ brachioradialis': a((ELBOW, P, 1)), 'long head of @ triceps brachii': a((ELBOW, M, 1)), 'lateral head of @ triceps brachii': a((ELBOW, M, 1)), 'medial head of @ triceps brachii': a((ELBOW, M, 1)), '@ anconeus': a((ELBOW, M, 1)),
 # forearm
 'humeral head of @ pronator teres': a((PRON, P, 1)), '@ pronator quadratus': a((PRON, P, 1)), '@ supinator': a((PRON, M, 1)), '@ flexor carpi radialis': a((WR_F, P, .5), (WR_T, P, .5)), '@ palmaris longus': a((WR_F, P, 1)), 'humeral head of @ flexor carpi ulnaris': a((WR_F, P, .5), (WR_T, M, .5)), 'ulnar head of @ flexor carpi ulnaris': a((WR_F, P, .5), (WR_T, M, .5)),
 'humeroulnar head of @ flexor digitorum superficialis': a((INDEX, P, .5), (MIDDLE, P, .5)), 'radial head of @ flexor digitorum superficialis': a((INDEX, P, .5), (MIDDLE, P, .5)), '@ flexor digitorum profundus': a((INDEX, P, .5), (MIDDLE, P, .5)), '@ flexor pollicis longus': a((THUMB, P, 1)),
 '@ extensor carpi radialis longus': a((WR_F, M, .5), (WR_T, P, .5)), '@ extensor carpi radialis brevis': a((WR_F, M, 1)), '@ extensor digitorum': a((INDEX, M, .5), (MIDDLE, M, .5)), '@ extensor digiti minimi': a((MIDDLE, M, 1)), 'humeral head of @ extensor carpi ulnaris': a((WR_F, M, .5), (WR_T, M, .5)), 'ulnar head of @ extensor carpi ulnaris': a((WR_F, M, .5), (WR_T, M, .5)),
 '@ extensor indicis': a((INDEX, M, 1)), '@ extensor pollicis longus': a((THUMB, M, 1)), '@ extensor pollicis brevis': a((THUMB, M, 1)), '@ abductor pollicis longus': a((WR_T, P, 1)),
 # hip and thigh
 '@ gluteus maximus': a((HIP_F, M, .8), (HIP_R, M, .2)), '@ gluteus medius': a((HIP_A, P, 1)), '@ gluteus minimus': a((HIP_A, P, .6), (HIP_R, P, .4)), '@ tensor fasciae latae': a((HIP_F, P, .4), (HIP_A, P, .4), (HIP_R, P, .2)), '@ piriformis': a((HIP_R, M, 1)), '@ obturator internus': a((HIP_R, M, 1)), '@ obturator externus': a((HIP_R, M, 1)), '@ gemellus superior': a((HIP_R, M, 1)), '@ gemellus inferior': a((HIP_R, M, 1)), '@ quadratus femoris': a((HIP_R, M, 1)),
 '@ iliacus': a((HIP_F, P, 1)), '@ psoas major': a((HIP_F, P, 1)), '@ rectus femoris': a((HIP_F, P, .4), (KNEE, M, .6)), '@ sartorius': a((HIP_F, P, .7), (KNEE, P, .3)), '@ vastus lateralis': a((KNEE, M, 1)), '@ vastus medialis': a((KNEE, M, 1)), '@ vastus intermedius': a((KNEE, M, 1)),
 '@ pectineus': a((HIP_A, M, .5), (HIP_F, P, .5)), '@ adductor longus': a((HIP_A, M, 1)), '@ adductor brevis': a((HIP_A, M, 1)), '@ adductor magnus': a((HIP_A, M, .6), (HIP_F, M, .4)), '@ adductor minimus': a((HIP_A, M, 1)), '@ gracilis': a((HIP_A, M, .7), (KNEE, P, .3)),
 'long head of @ biceps femoris': a((HIP_F, M, .5), (KNEE, P, .5)), 'short head of @ biceps femoris': a((KNEE, P, 1)), '@ semitendinosus': a((HIP_F, M, .5), (KNEE, P, .5)), '@ semimembranosus': a((HIP_F, M, .5), (KNEE, P, .5)),
 # lower leg and foot
 'lateral head of @ gastrocnemius': a((ANK_U, M, .8), (KNEE, P, .2)), 'medial head of @ gastrocnemius': a((ANK_U, M, .8), (KNEE, P, .2)), '@ soleus': a((ANK_U, M, 1)), '@ popliteus': a((KNEE, P, 1)), '@ tibialis anterior': a((ANK_U, P, .7), (ANK_I, P, .3)), '@ tibialis posterior': a((ANK_I, P, .7), (ANK_U, M, .3)), '@ extensor digitorum longus': a((ANK_U, P, 1)), '@ extensor hallucis longus': a((ANK_U, P, 1)), '@ flexor digitorum longus': a((ANK_U, M, .5), (ANK_I, P, .5)), '@ flexor hallucis longus': a((ANK_U, M, .5), (ANK_I, P, .5)),
 '@ fibularis longus': a((ANK_I, M, 1)), '@ fibularis brevis': a((ANK_I, M, 1)), '@ fibularis tertius': a((ANK_I, M, .5), (ANK_U, P, .5)), '@ extensor digitorum brevis': [], '@ abductor hallucis': [], '@ flexor digitorum brevis': [], 'abductor digiti minimi of @ foot': [], '@ flexor accessorius': [],
 # trunk
 '@ rectus abdominis': a((SPINE_F, P, 1)), '@ external oblique': a((SPINE_F, P, .4), (SPINE_S, P, .4), (SPINE_T, P, .2)), '@ internal oblique': a((SPINE_F, P, .4), (SPINE_S, P, .4), (SPINE_T, M, .2)), '@ quadratus lumborum': a((SPINE_S, P, .6), (SPINE_F, M, .4)),
 '@ iliocostalis lumborum': a((SPINE_F, M, .7), (SPINE_S, P, .3)), '@ iliocostalis thoracis': a((SPINE_F, M, .7), (SPINE_S, P, .3)), '@ longissimus thoracis': a((SPINE_F, M, 1)), '@ spinalis thoracis': a((SPINE_F, M, 1)), '@ multifidus': a((SPINE_F, M, .8), (SPINE_T, M, .2)),
 # neck
 '@ sternocleidomastoid': a((NECK_F, P, .5), (NECK_T, P, .5)), '@ scalenus anterior': a((NECK_F, P, 1)), '@ scalenus medius': a((NECK_F, P, 1)), '@ scalenus posterior': [], '@ splenius capitis': a((NECK_F, M, .6), (NECK_T, M, .4)), '@ splenius cervicis': a((NECK_F, M, 1)), '@ semispinalis capitis': a((NECK_F, M, 1)), '@ longissimus capitis': a((NECK_F, M, 1)), '@ sternohyoid': [], '@ omohyoid': [],
}
SPLIT = {SPINE_S, SPINE_T, NECK_T}  # a left trunk or neck muscle does the opposite turn
LEFT_ARM = {SH_F: 13, SH_A: 14, SH_R: 15, ELBOW: 16}  # body 2 has no hinge in the left forearm and hand
def drive(name, side):
    """[(solver muscle, weight)] for a muscle of side 'right' or 'left'."""
    o = []
    for h, s, w in MUSCLES[name]:
        if side == 'left':
            if h in SPLIT: s = 1-s
            elif 3 <= h <= 12:
                if h not in LEFT_ARM: continue
                h = LEFT_ARM[h]
            elif 17 <= h <= 22: h += 6
        o.append((2*h+s, w))
    return o
TENDONS = ['@ calcaneal tendon', '@ iliotibial tract', 'flexor retinaculum of @ wrist', 'interosseous membrane of @ forearm', 'interosseous membrane of @ leg', '@ long plantar ligament', '@ inguinal ligament']
MID_TENDONS = ['linea alba']
ORD = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split()
VERT = ['sacrum']+[f'{ORD[i]} lumbar vertebra' for i in range(4, -1, -1)]+[f'{ORD[i]} thoracic vertebra' for i in range(11, -1, -1)]+[f'{ORD[i]} cervical vertebra' for i in range(6, 1, -1)]+['axis', 'atlas']
DISC = [f'intervertebral disk of {v}' for v in VERT[1:-1]]
SKULL = ['frontal bone', 'occipital bone', 'sphenoid bone', 'ethmoid', 'vomer', 'mandible', '@ parietal bone', '@ temporal bone', '@ maxilla', '@ zygomatic bone', '@ nasal bone', '@ lacrimal bone', '@ palatine bone']
FINGER = ['index finger', 'middle finger', 'ring finger', 'little finger']; TOES = ['big toe', 'second toe', 'third toe', 'fourth toe', 'little toe']
CARPAL = ['scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate']
TARSAL = ['@ talus', '@ calcaneus', 'navicular bone of @ foot', '@ cuboid bone', '@ medial cuneiform bone', '@ intermediate cuneiform bone', '@ lateral cuneiform bone']
def bones():
    """[(name, bone of the picture)]. Names of the picture bones are in rig.js."""
    o = [('sacrum', 'pelvis'), ('@ hip bone', 'pelvis')]
    o += [(v, 'v:'+str(i)) for i, v in enumerate(VERT) if i]
    o += [(d, 'd:'+str(i+1)) for i, d in enumerate(DISC)]
    o += [(f'@ {n} rib', 'chest') for n in ORD]+[('@ costal cartilage', 'chest')]*0+[(f'@ {n} costal cartilage', 'chest') for n in ORD[:7]]+[(n, 'chest') for n in ('manubrium', 'body of sternum', 'xiphoid process')]
    o += [(s, 'head') for s in SKULL]+[('hyoid bone', 'neck')]
    o += [('@ clavicle', 'clavicle'), ('@ scapula', 'scapula'), ('@ humerus', 'humerus'), ('@ ulna', 'ulna'), ('@ radius', 'radius')]+[('@ '+c, 'palm') for c in CARPAL]+[(f'@ {ORD[i]} metacarpal bone', 'palm' if i else 'finger:13') for i in range(5)]
    o += [(f'{k} phalanx of @ {f}', f'finger:{3*i+j+1}') for i, f in enumerate(FINGER) for j, k in enumerate(('proximal', 'middle', 'distal'))]+[('proximal phalanx of @ thumb', 'finger:14'), ('distal phalanx of @ thumb', 'finger:15')]
    o += [('@ femur', 'femur'), ('@ patella', 'patella'), ('@ tibia', 'shin'), ('@ fibula', 'shin')]+[(n, 'foot') for n in TARSAL]+[(f'@ {ORD[i]} metatarsal bone', 'foot') for i in range(5)]
    o += [(f'{k} phalanx of @ {t}', 'toes') for t in TOES for k in ('proximal', 'middle', 'distal') if not (t == 'big toe' and k == 'middle')]
    return o

ARM_WORDS = ('biceps brachii', 'brachi', 'triceps', 'anconeus', 'pronator', 'supinator', 'carpi', 'palmaris', 'pollicis', 'digitorum superficialis', 'digitorum profundus', 'extensor digitorum', 'digiti minimi', 'indicis', 'wrist', 'forearm', 'humerus', 'ulna', 'radius', 'finger', 'thumb', 'metacarpal', 'hand')+tuple(CARPAL)
LEG_WORDS = ('foot', 'toe', 'femor', 'femur', 'glute', 'gemell', 'obturator', 'piriformis', 'fasciae', 'sartorius', 'vastus', 'pectineus', 'adductor', 'gracilis', 'semit', 'semim', 'gastrocnemius', 'soleus', 'popliteus', 'tibia', 'fibula', 'digitorum longus', 'digitorum brevis', 'hallucis', 'accessorius', 'patella', 'calcane', 'iliotibial', 'leg', 'talus', 'cuneiform', 'cuboid', 'navicular', 'metatarsal', 'plantar', 'quadratus femoris')
def limb(n):
    """'leg', 'arm' or 'trunk': which bones of the picture may move a part."""
    if n == 'pronator' or any(w in n for w in LEG_WORDS): return 'leg'
    return 'arm' if any(w in n for w in ARM_WORDS) else 'trunk'
