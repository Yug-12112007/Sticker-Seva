// History page helper: copies each table's column headings into its cells
// (data-label), so the mobile card view can show a name above every value.
// Works with Gujarati/English switching and with rows that history.js rebuilds.
(function () {

    const tables = document.querySelectorAll(".history-table-container table");

    function addLabels(table) {

        const heads = Array.from(table.querySelectorAll("thead th")).map(
            function (th) { return th.textContent.trim(); }
        );

        table.querySelectorAll("tbody tr").forEach(function (row) {
            Array.from(row.children).forEach(function (cell, index) {
                if (cell.colSpan > 1) return;

                if (heads[index]) {
                    cell.setAttribute("data-label", heads[index]);
                }
            });
        });
    }

    tables.forEach(function (table) {

        addLabels(table);

        const body = table.querySelector("tbody");

        if (body) {
            new MutationObserver(function () {
                addLabels(table);
            }).observe(body, { childList: true });
        }
    });

    window.addEventListener("languageChanged", function () {
        tables.forEach(addLabels);
    });

})();