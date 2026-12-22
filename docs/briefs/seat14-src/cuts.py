# phrase starts per line: segment index in segs.json (float = absolute second in the take); last = final segment
import json
G=json.load(open('../segs.json'))
P={'r1':dict(n1a=([0,1,4],4),n1b=([5,6],6),n1c=([7,9,10,11,12,13,14],14),d1=([15,16],16),n3a=([17,18],18),n3b=([19,20,21,22,23,24],24),d2=([25],25),n5a=([26,27,28,29,30,31,32],32),n5b=([33,34,36,37],37),n5c=(list(range(38,47)),46),d3a=([47],47),d3b=([48],48),n7a=([49,50,51,95.9],51),n7b=([52],52),n7c=([53,54],54),d4=([55,103.9,56],56),d5=([57],57),n9a=([58,59,60],60),n9b=([61,62],62),d6=([63,64],64),n11a=([65,66,67,68],68),n11b=(list(range(69,75)),74),n11c=([75,76],76),n11d=([77],77),n11e=([78,80,81,82,84],84)),
'r2':dict(s1=([0,1],1),s2=([2,4,5,6,7],7),s3=([8,9,10,11],11),s4=([12,13],13),w1=([14,15],15)),'r3':dict(m1=([0,1],1),m2=([2,3,4],4))}
C={}
for r,q in P.items():
    s=G[r]
    for k,(st,last) in q.items(): p=[s[i][0] if isinstance(i,int) else i for i in st];C[k]=[p[0],s[last][1],p]
json.dump(C,open('cuts.json','w'))
