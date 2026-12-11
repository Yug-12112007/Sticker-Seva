// Extra Gujarati / English texts (stickers alerts, dashboard, small fixes).
// Load it right AFTER js/language.js and BEFORE the page's own js file.
// It adds new keys on top of language.js without changing that file.
(function () {

    const extra = {

        en: {
            edit: "Edit",
            delete: "Delete",

            stickerInternetEdit: "Internet is required to edit stickers.",
            stickerEditPrompt: "Enter new sticker name:",
            stickerUpdated: "Sticker updated successfully!",
            stickerUpdateError: "Sticker could not be updated.",
            stickerInternetDelete: "Internet is required to delete stickers.",
            stickerDeleteConfirm: "Are you sure you want to delete this sticker?",
            stickerDeleted: "Sticker deleted successfully!",
            stickerDeleteError: "Sticker could not be deleted.",
            stickerJpgOnly: "Please select JPG image only.",
            stickerImageTooBig: "Image size must be less than 600 KB.",
            stickerInternetAdd: "Internet connection is required to add a new sticker.",
            stickerEnterName: "Please enter sticker name.",
            stickerSelectPhoto: "Please select a JPG photo.",
            stickerSaving: "Saving...",
            stickerSaved: "Sticker saved successfully!",
            stickerSaveError: "Sticker could not be saved.",
            stickerImageReadError: "Image could not be read.",
            somethingWrong: "Something went wrong.",

            syncOffline: "Offline - Showing saved data",
            syncOnline: "Online - Data synced",
            stickersCount: "Stickers",
            noActivityTitle: "No Activity Yet",
            noActivityText: "Your daily donation records will appear here.",

            historyDeleteTitle: "Delete history",
            historyDeleteConfirm: "Delete all records of this date? This will permanently remove the entry and its transfers.",
            historyDeleted: "History deleted successfully!",
            historyDeleteError: "History could not be deleted.",
            historyInternetDelete: "Internet is required to delete history.",

            // key that was missing in English
            syncPending: "Firebase sync is still pending."
        },

        gu: {
            edit: "એડિટ",
            delete: "ડિલીટ",

            stickerInternetEdit: "સ્ટિકર એડિટ કરવા માટે ઇન્ટરનેટ જરૂરી છે.",
            stickerEditPrompt: "સ્ટિકરનું નવું નામ લખો:",
            stickerUpdated: "સ્ટિકર સફળતાપૂર્વક અપડેટ થયું!",
            stickerUpdateError: "સ્ટિકર અપડેટ થઈ શક્યું નથી.",
            stickerInternetDelete: "સ્ટિકર ડિલીટ કરવા માટે ઇન્ટરનેટ જરૂરી છે.",
            stickerDeleteConfirm: "શું તમે આ સ્ટિકર ડિલીટ કરવા માંગો છો?",
            stickerDeleted: "સ્ટિકર સફળતાપૂર્વક ડિલીટ થયું!",
            stickerDeleteError: "સ્ટિકર ડિલીટ થઈ શક્યું નથી.",
            stickerJpgOnly: "કૃપા કરીને ફક્ત JPG ફોટો પસંદ કરો.",
            stickerImageTooBig: "ફોટાનું કદ 600 KB કરતાં ઓછું હોવું જોઈએ.",
            stickerInternetAdd: "નવું સ્ટિકર ઉમેરવા માટે ઇન્ટરનેટ કનેક્શન જરૂરી છે.",
            stickerEnterName: "કૃપા કરીને સ્ટિકરનું નામ લખો.",
            stickerSelectPhoto: "કૃપા કરીને JPG ફોટો પસંદ કરો.",
            stickerSaving: "સેવ થઈ રહ્યું છે...",
            stickerSaved: "સ્ટિકર સફળતાપૂર્વક સેવ થયું!",
            stickerSaveError: "સ્ટિકર સેવ થઈ શક્યું નથી.",
            stickerImageReadError: "ફોટો વાંચી શકાયો નથી.",
            somethingWrong: "કંઈક ખોટું થયું.",

            syncOffline: "ઓફલાઇન - સેવ કરેલો ડેટા બતાવવામાં આવી રહ્યો છે",
            syncOnline: "ઓનલાઇન - ડેટા સિંક થઈ ગયો",
            stickersCount: "સ્ટિકર",
            noActivityTitle: "હજુ સુધી કોઈ પ્રવૃત્તિ નથી",
            noActivityText: "તમારી દૈનિક વિતરણ નોંધ અહીં દેખાશે.",

            historyDeleteTitle: "હિસ્ટ્રી ડિલીટ કરો",
            historyDeleteConfirm: "આ તારીખની બધી નોંધ ડિલીટ કરવી છે? આ નોંધ અને તેના ટ્રાન્સફર હંમેશા માટે કાઢી નંખાશે.",
            historyDeleted: "હિસ્ટ્રી સફળતાપૂર્વક ડિલીટ થઈ!",
            historyDeleteError: "હિસ્ટ્રી ડિલીટ થઈ શકી નથી.",
            historyInternetDelete: "હિસ્ટ્રી ડિલીટ કરવા માટે ઇન્ટરનેટ જરૂરી છે.",

            // key that was missing in Gujarati
            syncFailed: "ફાયરબેઝ સિંક હજી બાકી છે."
        }
    };

    document.addEventListener("DOMContentLoaded", function () {

        const base = window.getLanguageText;

        window.getLanguageText = function (key) {

            const lang =
                localStorage.getItem("stickerDonation_language") || "en";

            if (extra[lang] && extra[lang][key] !== undefined) {
                return extra[lang][key];
            }

            const value = base ? base(key) : key;

            if (value === key && extra.en[key] !== undefined) {
                return extra.en[key];
            }

            return value;
        };
    });

})();