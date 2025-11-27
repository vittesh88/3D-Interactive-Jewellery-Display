// Global state management
        const sceneState = {
            isFocused: false,
            focusedRing: null,
            originalDragRotation: 0
        };

        // --- CUSTOM COMPONENT: DRAG-ROTATE (Unchanged) ---
        AFRAME.registerComponent('drag-rotate', {
            init: function () {
                this.isDragging = false;
                this.previousPosition = { x: 0, y: 0 };
                this.rotationY = this.el.getAttribute('rotation').y;

                this.onMouseDown = this.onMouseDown.bind(this);
                this.onMouseMove = this.onMouseMove.bind(this);
                this.onMouseUp = this.onMouseUp.bind(this);

                this.el.addEventListener('mousedown', this.onMouseDown);
                window.addEventListener('mousemove', this.onMouseMove);
                window.addEventListener('mouseup', this.onMouseUp);
            },
            remove: function () {
                this.el.removeEventListener('mousedown', this.onMouseDown);
                window.removeEventListener('mousemove', this.onMouseMove);
                window.removeEventListener('mouseup', this.onMouseUp);
            },
            onMouseDown: function (evt) {
                if (sceneState.isFocused) {
                    this.isDragging = true;
                    this.previousPosition.x = evt.clientX || evt.touches[0].clientX;
                    this.el.sceneEl.style.cursor = 'grabbing';
                    evt.stopPropagation();
                }
            },
            onMouseMove: function (evt) {
                if (!this.isDragging) return;
                const currentX = evt.clientX || evt.touches[0].clientX;
                const deltaX = currentX - this.previousPosition.x;
                this.previousPosition.x = currentX;
                const rotationFactor = 0.2;
                this.rotationY += deltaX * rotationFactor;
                this.el.object3D.rotation.y = THREE.MathUtils.degToRad(this.rotationY);
            },
            onMouseUp: function () {
                this.isDragging = false;
                this.el.sceneEl.style.cursor = 'pointer';
            }
        });


        // --- CUSTOM COMPONENT: FOCUS-RING (MODIFIED) ---
        AFRAME.registerComponent('focus-ring', {
            schema: {
                targetPos: { type: 'vec3', default: { x: 0, y: 1.5, z: 1.5 } },
                scale: { type: 'number', default: 1.0 }
            },

            init: function () {
                const el = this.el;
                const data = this.data;
                const button = document.getElementById('close-button');

                this.originalPos = el.object3D.position.clone();
                this.originalScale = el.object3D.scale.clone();
                this.originalRot = el.object3D.rotation.clone();

                // 3. Focus Interaction: Click handler
                el.addEventListener('click', () => {
                    if (sceneState.isFocused) return;

                    sceneState.isFocused = true;
                    sceneState.focusedRing = el;
                    
                    // 1. Add drag-rotate for manual control
                    el.setAttribute('drag-rotate', '');

                    // 2. Add AUTOMATIC SPIN (New Requirement)
                    el.setAttribute('animation__spin', {
                        property: 'rotation',
                        to: '0 360 0', 
                        loop: true,   
                        dur: 4000,    // 4 second rotation cycle
                        easing: 'linear'
                    });

                    // Animation (Smoothly upwards and forwards & Scale up slightly)
                    el.setAttribute('animation__move', {
                        property: 'position',
                        to: data.targetPos.x + ' ' + data.targetPos.y + ' ' + data.targetPos.z,
                        dur: 700,
                        easing: 'easeOutQuad'
                    });
                    el.setAttribute('animation__scale', {
                        property: 'scale',
                        to: data.scale + ' ' + data.scale + ' ' + data.scale,
                        dur: 700,
                        easing: 'easeOutQuad'
                    });

                    // Disable click on all other rings
                    document.querySelectorAll('.clickable').forEach(ring => {
                        if (ring !== el) {
                            ring.removeAttribute('class');
                        }
                    });
                    
                    button.style.display = 'block';
                });

                // 4. Return Interaction: Close button handler
                button.addEventListener('click', () => {
                    if (sceneState.focusedRing !== el) return;

                    // 3. REMOVE AUTOMATIC SPIN
                    el.removeAttribute('animation__spin');

                    // Animation back to original position and scale
                    el.setAttribute('animation__move', {
                        property: 'position',
                        to: this.originalPos.x + ' ' + this.originalPos.y + ' ' + this.originalPos.z,
                        dur: 500,
                        easing: 'easeInOutQuad'
                    });
                    el.setAttribute('animation__scale', {
                        property: 'scale',
                        to: this.originalScale.x + ' ' + this.originalScale.y + ' ' + this.originalScale.z,
                        dur: 500,
                        easing: 'easeInOutQuad'
                    });
                    
                    // Reset Y-rotation to original position
                    el.setAttribute('animation__rot', {
                        property: 'rotation',
                        to: this.originalRot.x + ' ' + this.originalRot.y + ' ' + this.originalRot.z,
                        dur: 500,
                        easing: 'easeInOutQuad'
                    });

                    // Cleanup after animation completes (wait for the duration)
                    setTimeout(() => {
                        sceneState.isFocused = false;
                        sceneState.focusedRing = null;
                        
                        el.removeAttribute('drag-rotate');

                        document.querySelectorAll('*').forEach(entity => {
                             if (entity.hasAttribute('focus-ring')) {
                                entity.setAttribute('class', 'clickable');
                            }
                        });

                        button.style.display = 'none';

                        el.removeAttribute('animation__move');
                        el.removeAttribute('animation__scale');
                        el.removeAttribute('animation__rot');

                    }, 500); // Match animation duration

                    button.style.display = 'none';
                });
            }
        });