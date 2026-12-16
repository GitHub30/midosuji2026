(module
 ;; Per-object [x,z,radius,visible radius] -> compact visible object list.
 ;; All coordinates are local metres. Also reused for nearby collision candidates.
 (memory (export "memory") 4)
 (func (export "visible") (param $n i32) (param $x f32) (param $z f32)
    (param $fx f32) (param $fz f32) (param $tan f32) (param $sec f32) (param $limit f32) (result i32)
    (local $p i32) (local $end i32) (local $write i32)
    (local $u f32) (local $v f32) (local $r f32) (local $range f32) (local $d f32) (local $side f32)
    (local.set $end (i32.shl (local.get $n) (i32.const 4)))
    (local.set $write (i32.const 196608))
    (block $done
     (loop $at
      (br_if $done (i32.ge_u (local.get $p) (local.get $end)))
      (local.set $u (f32.sub (f32.load (local.get $p)) (local.get $x)))
      (local.set $v (f32.sub (f32.load offset=4 (local.get $p)) (local.get $z)))
      (local.set $r (f32.load offset=8 (local.get $p)))
      (local.set $range (f32.add (local.get $r) (f32.min (local.get $limit) (f32.load offset=12 (local.get $p)))))
      (block $skip
       (br_if $skip (f32.gt (f32.add (f32.mul (local.get $u) (local.get $u)) (f32.mul (local.get $v) (local.get $v))) (f32.mul (local.get $range) (local.get $range))))
       (local.set $d (f32.add (f32.mul (local.get $fx) (local.get $u)) (f32.mul (local.get $fz) (local.get $v))))
       (br_if $skip (f32.lt (local.get $d) (f32.neg (local.get $r))))
       (local.set $side (f32.abs (f32.sub (f32.mul (local.get $fx) (local.get $v)) (f32.mul (local.get $fz) (local.get $u)))))
       (br_if $skip (f32.gt (local.get $side) (f32.add (f32.mul (local.get $d) (local.get $tan)) (f32.mul (local.get $r) (local.get $sec)))))
       (i32.store (local.get $write) (i32.shr_u (local.get $p) (i32.const 4)))
       (local.set $write (i32.add (local.get $write) (i32.const 4)))
      )
      (local.set $p (i32.add (local.get $p) (i32.const 16)))
      br $at
     )
    )
    (i32.shr_u (i32.sub (local.get $write) (i32.const 196608)) (i32.const 2))
 )
)
