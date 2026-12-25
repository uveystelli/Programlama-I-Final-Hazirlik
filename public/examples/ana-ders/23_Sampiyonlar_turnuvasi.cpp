#include <iostream>
using namespace std;

int macPuani(int a, int b)
{
    if (a > b)
    {
        return 3;
    }
    return 0;
}

int main()
{
    int guc[3] = {50, 75, 40};
    int enYuksek = -1;
    int sampiyon = 0;
    for (int i = 0; i < 3; i++)
    {
        int toplam = 0;
        for (int j = 0; j < 3; j++)
        {
            if (i == j)
            {
                continue;
            }
            toplam = toplam + macPuani(guc[i], guc[j]);
        }
        if (toplam > enYuksek)
        {
            enYuksek = toplam;
            sampiyon = i;
        }
    }
    cout << "Sampiyon " << sampiyon
        << " - Puan: " << enYuksek
        << endl;
    return 0;
}
