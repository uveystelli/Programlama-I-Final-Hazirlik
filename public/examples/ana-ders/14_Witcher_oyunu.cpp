#include <iostream>
using namespace std;

int KarakterOlusturWitcher()
{
    int can = 100;
    int saldiri = 11;
    int savunma = 5;
    cout << "Karakter olusturuldu." << endl;
    return can + saldiri + savunma;
}

int KarakterOlusturCanavar()
{
    int can = 200;
    int saldiri = 3;
    int savunma = 15;
    cout << "Canavar olusturuldu." << endl;
    return can + saldiri + savunma;
}

int Saldir(int can, int savunma, int saldiri)
{
    can = can - (saldiri - savunma * 0.1);
    return can;
}

int main()
{
    int karakterCani = 100;
    int canavarCani = 200;
    int karakterPuani = KarakterOlusturWitcher();
    int canavarPuani = KarakterOlusturCanavar();

    if (karakterPuani >= canavarPuani)
    {
        cout << "Witcher baslayacak!" << endl;
    }
    else
    {
        cout << "Canavar baslayacak!" << endl;
        for (int i = 0; i < 50; i++)
        {
            karakterCani = Saldir(karakterCani, 5, 3);
            canavarCani = Saldir(canavarCani, 15, 11);
            cout << "Karakter: " << karakterCani << endl;
            cout << "Canavar: " << canavarCani << endl;
        }
    }
    return 0;
}
