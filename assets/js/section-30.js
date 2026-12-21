/* ============================================================
   নির্ভীক হোমিও
   ৩০ নম্বর শিরোনাম: অন্য পেজ থেকে অতিরিক্ত লক্ষণ যোগ করা
   ============================================================ */

(function () {
    if (window.__section30Loaded) return;
    window.__section30Loaded = true;

    var selectedItems = new Map();
    var pageCache = new Map();
    var currentFile = '';
    var currentTitle = '';

    function bengaliToEnglishNumber(text) {
        var map = {
            '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
            '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
        };
        return text.replace(/[০-৯]/g, function (digit) {
            return map[digit];
        });
    }

    function getSectionTitle(section) {
        var titleElement = section.querySelector('h3 span:first-child');
        if (titleElement) {
            return titleElement.textContent.trim();
        }

        var heading = section.querySelector('h3');
        if (!heading) return '';

        var clone = heading.cloneNode(true);
        var arrow = clone.querySelector('.arrow');
        if (arrow) arrow.remove();
        return clone.textContent.trim();
    }

    function getSectionNumber(title) {
        var englishTitle = bengaliToEnglishNumber(title);
        var match = englishTitle.match(/^\s*(\d+)\s*\./);
        return match ? parseInt(match[1], 10) : null;
    }

    function makeKey(file, sectionTitle, originalName, value) {
        return [file, sectionTitle, originalName || '', value].join('|');
    }

    function renderSelectedItems() {
        var list = document.getElementById('section30SelectedList');
        var clearButton = document.getElementById('section30ClearAll');
        if (!list) return;

        list.innerHTML = '';

        if (selectedItems.size === 0) {
            var empty = document.createElement('p');
            empty.className = 'section-30-empty';
            empty.textContent = 'এখনো কোনো অতিরিক্ত লক্ষণ যোগ করা হয়নি।';
            list.appendChild(empty);
            if (clearButton) clearButton.style.display = 'none';
            return;
        }

        if (clearButton) clearButton.style.display = '';

        selectedItems.forEach(function (item, key) {
            var label = document.createElement('label');
            label.className = 'section-30-selected-item';

            var checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = 'additionalPageSymptoms';
            checkbox.value = item.fullText;
            checkbox.checked = true;
            checkbox.addEventListener('change', function () {
                if (!checkbox.checked) {
                    selectedItems.delete(key);
                    renderSelectedItems();
                }
            });

            var text = document.createElement('span');
            text.className = 'section-30-selected-text';
            text.textContent = item.fullText;

            var removeButton = document.createElement('button');
            removeButton.type = 'button';
            removeButton.className = 'section-30-remove-btn';
            removeButton.textContent = '×';
            removeButton.setAttribute('aria-label', 'বাদ দিন');
            removeButton.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                selectedItems.delete(key);
                renderSelectedItems();
            });

            label.appendChild(checkbox);
            label.appendChild(text);
            label.appendChild(removeButton);
            list.appendChild(label);
        });
    }

    function updateModalCount() {
        var body = document.getElementById('section30ModalBody');
        var countElement = document.getElementById('section30ModalCount');
        if (!body || !countElement) return;

        var count = body.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked').length;

        body.querySelectorAll('textarea').forEach(function (textarea) {
            if (textarea.value.trim()) count++;
        });

        body.querySelectorAll('select').forEach(function (select) {
            if (select.value) count++;
        });

        countElement.textContent = count > 0 ? count + 'টি নির্বাচিত' : '';
    }

    function prepareSectionClone(section, file, pageTitle) {
        var clone = section.cloneNode(true);
        var sectionTitle = getSectionTitle(clone);

        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(function (element) {
            element.removeAttribute('id');
        });

        clone.querySelectorAll('input, textarea, select').forEach(function (field) {
            var originalName = field.getAttribute('name') || '';
            field.dataset.originalName = originalName;
            field.removeAttribute('name');

            if (field.type === 'checkbox' || field.type === 'radio') {
                var value = field.value || '';
                var key = makeKey(file, sectionTitle, originalName, value);
                field.dataset.section30Key = key;
                field.dataset.section30Value = value;
                field.checked = selectedItems.has(key);
            } else if (field.tagName.toLowerCase() === 'textarea' || field.tagName.toLowerCase() === 'select') {
                var fieldKey = makeKey(file, sectionTitle, originalName, field.tagName.toLowerCase());
                field.dataset.section30Key = fieldKey;
                if (selectedItems.has(fieldKey)) {
                    field.value = selectedItems.get(fieldKey).rawValue || '';
                }
            }
        });

        return clone;
    }

    function extractOwnSections(html, file, pageTitle) {
        var parser = new DOMParser();
        var doc = parser.parseFromString(html, 'text/html');
        var sections = doc.querySelectorAll('#symptomForm .section');

        if (sections.length === 0) {
            sections = doc.querySelectorAll('.section');
        }

        var result = [];

        sections.forEach(function (section) {
            if (section.id === 'section-30') return;

            var title = getSectionTitle(section);
            var number = getSectionNumber(title);

            // ১-২ এবং ৩০-৫১ বাদ দিয়ে শুধু ওই পেজের নিজস্ব শিরোনাম নেওয়া হবে
            if (number !== null && (number <= 2 || number >= 30)) return;

            result.push(prepareSectionClone(section, file, pageTitle));
        });

        return result;
    }

    function showModal() {
        var modal = document.getElementById('section30Modal');
        if (!modal) return;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        var modal = document.getElementById('section30Modal');
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    function openPage(file, title) {
        currentFile = file;
        currentTitle = title;

        var modalTitle = document.getElementById('section30ModalTitle');
        var modalBody = document.getElementById('section30ModalBody');
        var optionSearch = document.getElementById('section30OptionSearch');

        if (modalTitle) modalTitle.textContent = title + ' থেকে লক্ষণ বেছে নিন';
        if (optionSearch) optionSearch.value = '';
        if (modalBody) modalBody.innerHTML = '<p class="section-30-loading">অপশন লোড হচ্ছে...</p>';

        showModal();
        updateModalCount();

        var loadHtml = pageCache.has(file)
            ? Promise.resolve(pageCache.get(file))
            : fetch(file).then(function (response) {
                if (!response.ok) {
                    throw new Error('পেজটি খুঁজে পাওয়া যায়নি');
                }
                return response.text();
            }).then(function (html) {
                pageCache.set(file, html);
                return html;
            });

        loadHtml.then(function (html) {
            if (!modalBody) return;

            var sections = extractOwnSections(html, file, title);
            modalBody.innerHTML = '';

            if (sections.length === 0) {
                modalBody.innerHTML = '<p class="section-30-loading">এই পেজে যোগ করার মতো অপশন পাওয়া যায়নি।</p>';
                updateModalCount();
                return;
            }

            sections.forEach(function (section, index) {
                modalBody.appendChild(section);

                if (index === 0) {
                    var firstGroup = section.querySelector('.checkbox-group, .section-content');
                    var firstArrow = section.querySelector('h3 .arrow');
                    if (firstGroup) {
                        firstGroup.classList.add('open');
                        if (firstGroup.classList.contains('checkbox-group')) {
                            firstGroup.style.display = 'flex';
                        } else {
                            firstGroup.style.display = 'block';
                        }
                    }
                    if (firstArrow) firstArrow.classList.add('open');
                }
            });

            modalBody.querySelectorAll('input, textarea, select').forEach(function (field) {
                field.addEventListener('change', updateModalCount);
                field.addEventListener('input', updateModalCount);
            });

            updateModalCount();
        }).catch(function (error) {
            console.error('Section 30 page load error:', error);
            if (modalBody) {
                modalBody.innerHTML = '<p class="section-30-loading">দুঃখিত, এই পেজের অপশন লোড করা যায়নি।</p>';
            }
            updateModalCount();
        });
    }

    function addSelectedFromModal() {
        var modalBody = document.getElementById('section30ModalBody');
        if (!modalBody || !currentFile) return;

        var collected = new Map();

        modalBody.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked').forEach(function (field) {
            var section = field.closest('.section');
            var sectionTitle = section ? getSectionTitle(section) : '';
            var value = field.dataset.section30Value || field.value || '';
            var key = field.dataset.section30Key || makeKey(currentFile, sectionTitle, field.dataset.originalName, value);

            collected.set(key, {
                file: currentFile,
                pageTitle: currentTitle,
                sectionTitle: sectionTitle,
                rawValue: value,
                fullText: currentTitle + ': ' + sectionTitle + ': ' + value
            });
        });

        modalBody.querySelectorAll('textarea').forEach(function (field) {
            var value = field.value.trim();
            if (!value) return;

            var section = field.closest('.section');
            var sectionTitle = section ? getSectionTitle(section) : '';
            var key = field.dataset.section30Key || makeKey(currentFile, sectionTitle, field.dataset.originalName, 'textarea');

            collected.set(key, {
                file: currentFile,
                pageTitle: currentTitle,
                sectionTitle: sectionTitle,
                rawValue: value,
                fullText: currentTitle + ': ' + sectionTitle + ': ' + value
            });
        });

        modalBody.querySelectorAll('select').forEach(function (field) {
            if (!field.value) return;

            var section = field.closest('.section');
            var sectionTitle = section ? getSectionTitle(section) : '';
            var selectedOption = field.options[field.selectedIndex];
            var displayValue = selectedOption ? selectedOption.textContent.trim() : field.value;
            var key = field.dataset.section30Key || makeKey(currentFile, sectionTitle, field.dataset.originalName, 'select');

            collected.set(key, {
                file: currentFile,
                pageTitle: currentTitle,
                sectionTitle: sectionTitle,
                rawValue: field.value,
                fullText: currentTitle + ': ' + sectionTitle + ': ' + displayValue
            });
        });

        // এই পেজ থেকে আগে যোগ করা, কিন্তু এখন বাদ দেওয়া অপশন সরিয়ে ফেলা হবে
        Array.from(selectedItems.entries()).forEach(function (entry) {
            var key = entry[0];
            var item = entry[1];
            if (item.file === currentFile && !collected.has(key)) {
                selectedItems.delete(key);
            }
        });

        collected.forEach(function (item, key) {
            selectedItems.set(key, item);
        });

        renderSelectedItems();
        closeModal();
    }

    function bindSection30() {
        var pageList = document.getElementById('section30PageList');
        var pageSearch = document.getElementById('section30PageSearch');
        var optionSearch = document.getElementById('section30OptionSearch');
        var modal = document.getElementById('section30Modal');
        var closeButton = document.getElementById('section30ModalClose');
        var cancelButton = document.getElementById('section30ModalCancel');
        var addButton = document.getElementById('section30ModalAdd');
        var clearButton = document.getElementById('section30ClearAll');

        var currentPageFile = decodeURIComponent(window.location.pathname.split('/').pop() || '');

        if (pageList) {
            pageList.querySelectorAll('.section-30-page-btn').forEach(function (button) {
                if (button.dataset.file === currentPageFile) {
                    button.style.display = 'none';
                }

                button.addEventListener('click', function () {
                    openPage(button.dataset.file, button.dataset.title || button.textContent.trim());
                });
            });
        }

        if (pageSearch && pageList) {
            pageSearch.addEventListener('keydown', function (event) {
                if (event.key === 'Enter') event.preventDefault();
            });

            pageSearch.addEventListener('input', function () {
                var query = pageSearch.value.trim().toLowerCase();
                pageList.querySelectorAll('.section-30-page-btn').forEach(function (button) {
                    if (button.dataset.file === currentPageFile) {
                        button.style.display = 'none';
                        return;
                    }
                    var text = (button.textContent + ' ' + button.dataset.file).toLowerCase();
                    button.style.display = text.indexOf(query) !== -1 ? '' : 'none';
                });
            });
        }

        if (optionSearch) {
            optionSearch.addEventListener('keydown', function (event) {
                if (event.key === 'Enter') event.preventDefault();
            });

            optionSearch.addEventListener('input', function () {
                var query = optionSearch.value.trim().toLowerCase();
                var modalBody = document.getElementById('section30ModalBody');
                if (!modalBody) return;

                modalBody.querySelectorAll('.checkbox-group label').forEach(function (label) {
                    var text = label.textContent.trim().toLowerCase();
                    label.style.display = !query || text.indexOf(query) !== -1 ? '' : 'none';
                });

                if (query) {
                    modalBody.querySelectorAll('.checkbox-group').forEach(function (group) {
                        group.classList.add('open');
                        group.style.display = 'flex';
                    });
                    modalBody.querySelectorAll('h3 .arrow').forEach(function (arrow) {
                        arrow.classList.add('open');
                    });
                }
            });
        }

        if (closeButton) closeButton.addEventListener('click', closeModal);
        if (cancelButton) cancelButton.addEventListener('click', closeModal);
        if (addButton) addButton.addEventListener('click', addSelectedFromModal);

        if (clearButton) {
            clearButton.addEventListener('click', function () {
                selectedItems.clear();
                renderSelectedItems();
            });
        }

        if (modal) {
            modal.addEventListener('click', function (event) {
                if (event.target === modal) closeModal();
            });
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') closeModal();
        });

        renderSelectedItems();
    }

    function initSection30() {
        var container = document.getElementById('section-30-container');
        if (!container || container.dataset.loaded === 'true') return;

        fetch('assets/snippets/section-30.html')
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('Section 30 snippet not found');
                }
                return response.text();
            })
            .then(function (html) {
                container.innerHTML = html;
                container.dataset.loaded = 'true';
                bindSection30();
                console.log('✅ Section 30 সফলভাবে লোড হয়েছে!');
            })
            .catch(function (error) {
                console.error('⚠ Section 30 লোড করতে সমস্যা হয়েছে:', error);
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSection30);
    } else {
        initSection30();
    }
})();
